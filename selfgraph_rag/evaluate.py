"""SelfGraph retrieval on FinanceBench (open 150), scored with the same metrics as the vector baseline.

Pipeline per question:
  1. Catalog graph: search Company entities (names + ticker aliases) from the question.
  2. Walk Company -[FILED]-> Filing and rank filings by the fiscal year / period / form the question asks about.
  3. Search cited page passages inside the top filings' graphs (SelfGraph passage search).
  4. If the question is about figures, walk Filing -[HAS_STATEMENT]-> Statement and put the statement pages it
     needs (income statement, balance sheet, cash flow statement) first.
Optional --dense re-ranks the pages of the routed filings with the same embedder as the baseline
(an ablation showing how much of the gain comes from graph routing).

Usage: python selfgraph_rag/evaluate.py --data data --graphs graphs [--dense wordllama]
"""
import argparse, asyncio, json, logging, re, sys, time, warnings
from collections import defaultdict
from pathlib import Path

import numpy as np

from ontology import explains, expand, sections_for, statements_for
from statements import filing_id
from stores import add_store_args, open_graph

warnings.filterwarnings("ignore")
logging.disable(logging.WARNING)

YEAR = re.compile(r"\b(?:FY\s?'?|fiscal(?: year)?\s)?((?:19|20)\d{2})\b|\bFY\s?'?(\d{2})\b", re.I)


def years_in(q: str):
    ys = []
    for m in YEAR.finditer(q):
        ys.append(int(m.group(1)) if m.group(1) else 2000 + int(m.group(2)))
    return ys


MONTHS = {m: i for i, m in enumerate(["january", "february", "march", "april", "may", "june", "july", "august",
                                        "september", "october", "november", "december"], 1)}
DATE = re.compile(r"\b(" + "|".join(MONTHS) + r")\s+(\d{1,2}),?\s+((?:19|20)\d{2})", re.I)
QUARTER = re.compile(r"\bQ([1-4])\b|\bQ([1-4])\s?(?:FY)?\s?((?:19|20)\d{2})|\b(?:FY)?((?:19|20)\d{2})\s?Q([1-4])\b", re.I)


def form_hint(q: str):
    ql = q.lower()
    if "8-k" in ql or "8k" in ql:
        return {"8k"}
    if re.search(r"\bq[1-4]\b|q[1-4]\s?(?:fy)?\s?20\d\d|20\d\dq[1-4]|quarter|10-q|10q", ql):
        return {"10q", "Earnings"}
    if "earnings" in ql or "press release" in ql:
        return {"Earnings"}
    if re.search(r"non[- ]?gaap|\badjusted\b", ql):  # non-GAAP figures are reported in earnings releases
        return {"Earnings", "10k"}
    if "10-k" in ql or "10k" in ql or "annual report" in ql:
        return {"10k"}
    return None


def quarter_in(q: str):
    m = QUARTER.search(q)
    if not m:
        return None
    return int(next(g for g in (m.group(1), m.group(2), m.group(5)) if g))


def date_in(q: str):
    m = DATE.search(q)
    return (int(m.group(3)), MONTHS[m.group(1).lower()], int(m.group(2))) if m else None


def score_filing(props, ys, form, quarter, date, latest_year):
    """Rank a company's filings against what the question asks for. Pure ontology, no learned weights."""
    s = 0.0
    if date:
        s -= abs(props["fiscal_year"] - date[0]) * 2
        if props.get("date"):
            y, mo, d = map(int, props["date"].split("-"))
            s += 4 - min(4, abs((y * 372 + mo * 31 + d) - (date[0] * 372 + date[1] * 31 + date[2])) / 7)
    elif ys:
        s -= abs(props["fiscal_year"] - max(ys)) * 2
    else:  # no period named: questions about "the company" read as its latest filing
        s -= (latest_year - props["fiscal_year"]) * 0.5
    if form:
        s += 3 if props["doc_type"] in form else 0
        s += 0.5 if props["doc_type"] == "Earnings" and "Earnings" in form else 0
    elif props["doc_type"] == "10k":
        s += 1
    if quarter and props.get("quarter") == quarter:
        s += 1
    return s


def mentions(q: str, entity) -> bool:
    ql = " " + re.sub(r"[^a-z0-9&]+", " ", q.lower()) + " "
    for n in [entity.name, *entity.aliases]:
        n = re.sub(r"[^a-z0-9&]+", " ", n.lower()).strip()
        if n and (f" {n} " in ql or f" {n}s " in ql):
            return True
    return False


class Router:
    def __init__(self, graphs: Path, a):
        self.graphs, self.a = graphs, a
        self.cat = open_graph("catalog", graphs, a)
        self.cache = {}

    async def __aenter__(self):
        await self.cat.__aenter__()
        return self

    async def __aexit__(self, *exc):
        for g in self.cache.values():
            await g.__aexit__(None, None, None)
        await self.cat.__aexit__(*exc)

    async def filings_for(self, q: str, n: int):
        hits = (await self.cat.search(q, types=["Company"], kinds=["entity"], k=5)).hits
        named = [h.entity for h in hits if mentions(q, h.entity)]
        if not named:  # no company named in the question: let every filing graph compete on passages
            return await self.global_route(q, n), None
        company = named[0]
        nb = await self.cat.neighbors(company.id, depth=1, types=["FILED"], limit=100)
        filings = [e.entity for e in nb.neighbors if e.entity.type == "Filing"]
        latest = max(f.properties["fiscal_year"] for f in filings)
        ys, form, qtr, date = years_in(q), form_hint(q), quarter_in(q), date_in(q)
        ranked = sorted(filings, key=lambda e: -score_filing(e.properties, ys, form, qtr, date, latest))
        return [e.properties["doc"] for e in ranked[:n]], company.name

    async def statement_pages(self, doc: str, kinds, per_kind: int = 2, order=None):
        """Pages of the statements a question needs, read off the catalog graph."""
        if not kinds:
            return []
        nb = await self.cat.neighbors(filing_id(doc), depth=1, types=["HAS_STATEMENT"], limit=10)
        by_kind = {e.entity.properties["kind"]: e.entity.properties["pages"] for e in nb.neighbors if e.entity.type == "Statement"}
        order = order or {}
        primary = {e.entity.properties["kind"]: set(e.entity.properties.get("primary") or [])
                   for e in nb.neighbors if e.entity.type == "Statement"}
        out = []
        for k in kinds:  # the statement's own pages first, then pages that only quote it
            pg = sorted(by_kind.get(k, []), key=lambda p: (p not in primary.get(k, ()), order.get((doc, p), 10_000 + p)))[:per_kind]
            out += [(doc, p) for p in pg if (doc, p) not in out]
        return out

    async def sections(self, doc: str):
        """{kind: pages} of a filing's sections, read off the catalog graph."""
        nb = await self.cat.neighbors(filing_id(doc), depth=1, types=["HAS_SECTION"], limit=50)
        return {e.entity.properties["kind"]: e.entity.properties["pages"] for e in nb.neighbors if e.entity.type == "Section"}

    async def global_route(self, q: str, n: int):
        docs = sorted(p.name[len("filing_"):-len(".done")] for p in self.graphs.glob("filing_*.done"))
        best = []
        for d in docs:
            ph = await self.pages(q, d, 1)
            if ph:
                best.append((ph[0][2], d))
        return [d for _, d in sorted(best, reverse=True)[:n]]

    async def filing_graph(self, doc):
        if doc not in self.cache:
            if len(self.cache) >= 6:  # Kuzu maps memory per open database; keep a few open
                old = next(iter(self.cache))
                await self.cache.pop(old).__aexit__(None, None, None)
            g = open_graph(f"filing_{doc}", self.graphs, self.a)
            await g.__aenter__()
            self.cache[doc] = g
        return self.cache[doc]

    async def pages(self, q: str, doc: str, k: int):
        g = await self.filing_graph(doc)
        res = await g.search(q, kinds=["passage"], k=k)
        out = []
        for h in res.hits:
            sid = h.passage.source_id
            d, p = sid.rsplit("#p", 1)
            out.append((d, int(p), h.score))
        return out


async def passage_hits(r, question: str, docs, k: int, a):
    """SelfGraph passage search inside the routed filings, scores normalised per filing."""
    hits = []
    for rank, d in enumerate(docs):
        ph = await r.pages(question if getattr(a, "no_ontology", False) else expand(question), d, k)
        top = max((h[2] for h in ph), default=1.0) or 1.0
        hits += [(dd, p, s / top - rank * 0.25) for dd, p, s in ph]
    hits.sort(key=lambda h: -h[2])
    return hits


async def graph_steps(r, question: str, docs, hits, a):
    """Section step, then statement step, on top of passage hits. Returns (ranked pages, {page: why})."""
    why = {}
    no_sections, no_statements = getattr(a, "no_sections", False), getattr(a, "no_statements", False)
    boost = getattr(a, "section_boost", 0.5)
    secs = sections_for(question) if docs and not no_sections else []
    if secs:  # Filing -[HAS_SECTION]-> Section: lift passages inside the parts the question points to
        spans = await r.sections(docs[0])
        inside = {}
        for i, k in enumerate(secs):
            for p in spans.get(k, []):
                inside.setdefault(p, boost * (1 - 0.1 * i))
                why.setdefault((docs[0], p), k)
        hits = [(d, p, s + (inside.get(p, 0) if d == docs[0] else 0)) for d, p, s in hits]
        have = {(d, p) for d, p, _ in hits}
        for k in secs[:2]:  # a section's opening page, even if the passage search missed it
            if spans.get(k) and (docs[0], spans[k][0]) not in have:
                hits.append((docs[0], spans[k][0], inside[spans[k][0]] + 0.2))
        hits.sort(key=lambda h: -h[2])
    first_pass = []
    for d, p, _ in hits:
        if (d, p) not in first_pass:
            first_pass.append((d, p))
    if docs and not no_statements:
        order = {h: i for i, h in enumerate(first_pass)}
        st = [(d, p, 0) for d, p in await r.statement_pages(docs[0], statements_for(question), order=order)]
        for d, p, _ in st:
            why[(d, p)] = "statement"
        if secs and explains(question):  # "what drove X": the explanation first, then the figures
            hits = hits[:2] + st + hits[2:]
        else:
            hits = st + hits
    seen, ranked = set(), []
    for d, p, *_ in hits:  # one entry per page
        if (d, p) not in seen:
            seen.add((d, p)); ranked.append((d, p))
    return ranked, why


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default="data")
    ap.add_argument("--graphs", default="graphs")
    ap.add_argument("--filings", type=int, default=2, help="how many routed filings to search")
    ap.add_argument("--no-ontology", action="store_true", help="ablation: skip finance synonym expansion")
    ap.add_argument("--no-statements", action="store_true", help="ablation: skip the statement-page step")
    ap.add_argument("--no-sections", action="store_true", help="ablation: skip the filing-section step")
    ap.add_argument("--section-boost", type=float, default=0.5)
    ap.add_argument("--dense", default=None, help="embedder spec to re-rank routed pages (ablation)")
    ap.add_argument("--ks", default="1,5,10,20")
    ap.add_argument("--out", default="results")
    add_store_args(ap)
    a = ap.parse_args()

    data = Path(a.data)
    qs = [json.loads(l) for l in open(data / "questions.jsonl")]
    ks = [int(k) for k in a.ks.split(",")]
    kmax = max(ks)

    dense = None
    if a.dense:
        sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "baseline"))
        from embedders import get_embedder
        emb = get_embedder(a.dense)
        chunks = [json.loads(l) for l in open(data / "chunks.jsonl")]
        C = np.load(data / f"emb_{a.dense.replace(':', '_').replace('/', '_')}.npy")
        by_doc = defaultdict(list)
        for i, c in enumerate(chunks):
            by_doc[c["doc"]].append(i)
        dense = (emb, chunks, C, by_doc)

    per_q, agg, routed_ok = [], defaultdict(list), 0
    async with Router(Path(a.graphs), a) as r:
        for q in qs:
            t0 = time.perf_counter()
            docs, company = await r.filings_for(q["question"], a.filings)
            routed_ok += bool(docs) and docs[0] == q["doc"]
            hits = []
            if dense:
                emb, chunks, C, by_doc = dense
                qv = emb([q["question"]], is_query=True) if getattr(emb, "supports_query", False) else emb([q["question"]])
                for rank, d in enumerate(docs):
                    idx = by_doc[d]
                    s = (C[idx] @ qv[0]) - rank * 0.05
                    hits += [(chunks[idx[j]]["doc"], chunks[idx[j]]["page"], float(s[j])) for j in range(len(idx))]
                hits.sort(key=lambda h: -h[2])
            else:
                hits = await passage_hits(r, q["question"], docs, kmax, a)
            ranked, _ = await graph_steps(r, q["question"], docs, hits, a)
            secs = time.perf_counter() - t0
            gold = {(d, p) for d, p in q["gold"]}
            first = next((i for i, h in enumerate(ranked[:kmax], 1) if h in gold), None)
            row = {"id": q["id"], "type": q["type"], "routed": docs, "company": company,
                   "mrr": 1 / first if first else 0.0, "secs": round(secs, 4), "top10": [f"{d}#p{p}" for d, p in ranked[:10]]}
            for k in ks:
                row[f"doc_hit@{k}"] = float(any(d == q["doc"] for d, _ in ranked[:k]))
                row[f"page_hit@{k}"] = float(any(h in gold for h in ranked[:k]))
            per_q.append(row)
            for m, v in row.items():
                if isinstance(v, float) and m != "secs":
                    agg[m].append(v); agg[f"{q['type']}/{m}"].append(v)

    summary = {m: round(float(np.mean(v)), 4) for m, v in agg.items()}
    lat = np.array([row["secs"] for row in per_q])
    summary["latency_s"] = {"mean": round(float(lat.mean()), 4), "p50": round(float(np.median(lat)), 4),
                            "p95": round(float(np.percentile(lat, 95)), 4)}
    summary.update({"system": "selfgraph" + ("" if a.no_ontology else "+ontology") + ("" if a.no_statements else "+statements")
                    + ("" if a.no_sections else "+sections")
                    + (f"+dense_{a.dense}" if a.dense else ""),
                    "route_top1_correct": round(routed_ok / len(qs), 4), "n_questions": len(qs)})
    out = Path(a.out); out.mkdir(exist_ok=True)
    name = "selfgraph" + ("_no_ontology" if a.no_ontology else "_ontology") + ("" if a.no_statements else "_statements") + ("" if a.no_sections else "_sections") + (f"_dense_{a.dense.replace(':', '_').replace('/', '_')}" if a.dense else "")
    stores = (a.store, a.filing_store or a.store)
    if stores != ("kuzu", "kuzu"):
        name += f"_catalog-{stores[0]}_filings-{stores[1]}"
        summary["stores"] = {"catalog": stores[0], "filings": stores[1]}
    (out / f"{name}.json").write_text(json.dumps({"summary": summary, "per_question": per_q}, indent=1))
    print(json.dumps({k: v for k, v in summary.items() if "/" not in k}, indent=1))


if __name__ == "__main__":
    asyncio.run(main())
