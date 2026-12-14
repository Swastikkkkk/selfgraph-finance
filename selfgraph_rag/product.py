"""The product graph: one SelfGraph namespace per company, with versioned figures and a versioned risk register.

What it uses from SelfGraph:
  - an ontology schema (types, synonyms, formula definitions) that check_answerable and retrieval ground on;
  - entities with aliases (tickers, short names) and resolver="default", so "MMM" and "3M Company" are 3M;
  - figures as Figure -[VALUE]-> Amount with max_count 1 and contradiction="supersede": when a later filing
    reports a different number for the same fiscal year, the older value is retired, not deleted, and
    relations.versions shows both (a restatement), each cited to its page;
  - the risk register as one source per company, re-inserted from each annual report with replace_source:
    the source diff lists the risks a filing added and the ones it no longer states;
  - certification: a figure two filings agree on is certified;
  - check_answerable, retrieve and export_facts for the site's export.

Usage: python selfgraph_rag/product.py --out web/public/data/product [--store kuzu --graphs ~/graphs]
"""
import argparse, asyncio, gzip, json, logging, re, sys, warnings
from collections import defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from figures import read_statement, column_years, LABEL  # noqa: E402
try:
    from stores import add_store_args, open_graph  # noqa: E402
except ImportError:  # the live-ticker backend ships only figures.py and product.py
    add_store_args = open_graph = None

warnings.filterwarnings("ignore")
logging.disable(logging.WARNING)
ROOT = Path(__file__).resolve().parent.parent

SCHEMA = {
    "entities": [
        {"name": "Company", "aliases": ["firm", "issuer", "registrant"]},
        {"name": "Filing", "aliases": ["report", "annual report", "10-K"]},
        {"name": "Metric", "aliases": ["line item", "financial metric"]},
        {"name": "Figure", "aliases": ["value", "amount reported"]},
        {"name": "Amount"},
        {"name": "RiskTopic", "aliases": ["risk", "risk factor"]},
    ],
    "relations": [
        {"type": "FILED", "from": {"types": ["Company"]}, "to": {"types": ["Filing"]}},
        {"type": "TRACKS", "from": {"types": ["Company"]}, "to": {"types": ["Metric"]}},
        {"type": "FOR_METRIC", "from": {"types": ["Figure"], "max_count": 1}, "to": {"types": ["Metric"]}},
        {"type": "VALUE", "from": {"types": ["Figure"], "max_count": 1}, "to": {"types": ["Amount"]}},
        {"type": "DISCLOSES", "from": {"types": ["Company"]}, "to": {"types": ["RiskTopic"]}},
    ],
}

# Risk topics: the ontology's vocabulary for Item 1A. A topic is disclosed when its terms appear at least twice.
RISKS = {
    "Cybersecurity": ["cybersecurity", "cyber-attack", "cyberattack", "cyber attack", "data breach", "security breach", "ransomware", "hacking"],
    "Pandemic": ["covid-19", "covid", "coronavirus", "pandemic"],
    "Climate change": ["climate change", "greenhouse gas", "extreme weather", "carbon emissions"],
    "Inflation": ["inflation", "inflationary"],
    "Interest rates": ["interest rate", "interest rates"],
    "Currency": ["foreign currency", "exchange rate", "currency exchange", "currency fluctuations"],
    "Tariffs and trade": ["tariff", "tariffs", "trade war", "trade policies", "trade restrictions", "export controls"],
    "Supply chain": ["supply chain", "supply disruption", "component shortages", "shortages of"],
    "Brexit": ["brexit", "withdrawal of the united kingdom"],
    "Russia and Ukraine": ["ukraine", "russia"],
    "China": ["china", "chinese government"],
    "Tax law": ["tax reform", "tax cuts and jobs act", "tax legislation", "changes in tax laws", "global minimum tax"],
    "Data privacy": ["privacy", "gdpr", "personal data", "personal information"],
    "Artificial intelligence": ["artificial intelligence", "generative ai", "machine learning"],
    "Acquisitions": ["acquisition", "acquisitions", "integrate acquired", "integration of"],
    "Debt and leverage": ["indebtedness", "credit rating", "leverage", "debt covenants"],
    "Pension": ["pension", "postretirement"],
    "Litigation": ["litigation", "lawsuits", "legal proceedings", "class action"],
    "Opioids": ["opioid", "opioids"],
    "Talc": ["talc"],
    "Labor": ["labor shortages", "unionization", "labor costs", "wage", "collective bargaining"],
    "Key personnel": ["key personnel", "key employees", "retain qualified", "senior management"],
    "Goodwill impairment": ["goodwill impairment", "impairment of goodwill", "impairment charges"],
    "Product recalls": ["recall", "recalls", "product liability"],
    "LIBOR transition": ["libor"],
    "Terrorism and conflict": ["terrorism", "terrorist", "armed conflict", "war"],
    "Commodity prices": ["commodity", "raw material", "raw materials", "energy prices"],
    "Regulation": ["regulation", "regulatory", "government regulation"],
    "Competition": ["competition", "competitive", "competitors"],
    "Economic downturn": ["recession", "economic downturn", "economic conditions", "macroeconomic"],
    "Intellectual property": ["intellectual property", "patent", "patents", "trademarks"],
    "ESG": ["esg", "sustainability", "environmental, social"],
}


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def money(v):
    return f"${v:,.1f}M" if abs(v) < 100 else f"${v:,.0f}M"


HEAD_1A = re.compile(r"item\s*1a\s*[.:\-\u2014]?\s*risk\s+factors", re.I)
NOT_HEAD = re.compile(r"(see|in|under|refer\w*|to|and|our|described|discussed|part\s*i,?)\s*[\"\u201c(]?\s*$", re.I)


STATEMENT_HEAD = {
    "income": re.compile(r"consolidated\s+statements?\s+of\s+(?:income|operations|earnings)(?!\s+and\s+comprehensive)|consolidated\s+income\s+statements?", re.I),
    "balance": re.compile(r"consolidated\s+balance\s+sheets?|consolidated\s+statements?\s+of\s+financial\s+position", re.I),
    "cashflow": re.compile(r"consolidated\s+statements?\s+of\s+cash\s*flows?", re.I),
}


def statement_heads(pages, kind):
    """Pages whose heading names the statement, for reports where the statement index missed it."""
    out = []
    for i, t in enumerate(pages):
        head = re.sub(r"(?<=\w) (?=[a-z]\b)", "", t[:260])  # "Incom e", "Shee t", "Flow s"
        m = STATEMENT_HEAD[kind].search(head)
        # the heading opens the page (after a running header), not a sentence that mentions it
        if m and m.start() < 110 and not re.search(r"notes to|index to|beginning page", head[:m.start() + 40], re.I) and column_years(t):
            out.append(i)
    return out[:2]


def find_risk_pages(pages, f):
    """Item 1A pages: from the heading (not a table of contents line or a cross reference) to Item 1B or 2."""
    start = None
    for i, t in enumerate(pages):
        for m in HEAD_1A.finditer(t):
            before, after = t[max(0, m.start() - 40):m.start()], t[m.end():m.end() + 400].lower()
            if NOT_HEAD.search(before) or re.search(r"item\s*(1b|2)\b", after):
                continue
            start = i
            break
        if start is not None:
            break
    known = f["sections"].get("risk") or []
    if start is None or (known and start < known[0] - 1):  # a heading-like line on a contents page
        start = known[0] if known else None
    if start is None:
        return []
    end = start + 1
    while end < min(len(pages), start + 25) and not re.search(r"item\s*(1b|2)\s*[.:\-\u2014]?\s*(unresolved|properties)", pages[end], re.I):
        end += 1
    return list(range(start, min(end + 1, len(pages))))


def risk_hits(pages, risk_pages):
    hits = {}
    for p in risk_pages:
        low = pages[p].lower()
        for topic, terms in RISKS.items():
            n = sum(len(re.findall(r"\b" + re.escape(t) + r"\b", low)) for t in terms)
            if n:
                h = hits.setdefault(topic, {"count": 0, "page": p, "best": 0})
                h["count"] += n
                if n > h["best"]:
                    h["best"], h["page"] = n, p
    out = {}
    for topic, h in hits.items():
        if h["count"] < 2:
            continue
        low = pages[h["page"]].lower()
        at = min((low.find(t) for t in RISKS[topic] if low.find(t) >= 0), default=0)
        s = pages[h["page"]][max(0, at - 120): at + 180]
        out[topic] = {"count": h["count"], "page": h["page"], "quote": re.sub(r"\s+", " ", s).strip()}
    return out


def web_pages(doc):
    return json.load(gzip.open(ROOT / "web/public/data/filings" / f"{doc}.json.gz"))["pages"]


async def build_company(name, aliases, filings, a=None, load_pages=web_pages, graph=None):
    """Insert a company's annual reports oldest first; returns the export for the site.
    filings: catalog rows (doc, name, fiscal_year, statements, sections). graph: an open SelfGraph to use
    instead of the store from the command line (the live-ticker backend passes its own)."""
    cid = "company:" + slug(name)
    fig_rel, fig_meta, risk_events, filed = {}, {}, [], []
    ctx = graph if graph is not None else open_graph("product_" + slug(name), Path(a.graphs), a)
    async with ctx as g:
        g_kw = dict(schema=SCHEMA, contradiction="supersede")
        await g.insert.facts({"entities": [{"id": cid, "type": "Company", "name": name, "aliases": aliases}]}, **g_kw)
        for f in filings:
            doc, fy = f["doc"], f["fiscal_year"]
            when = f"{fy + 1}-02-15"  # annual reports are filed after year end; orders the versions
            pages = load_pages(doc)
            fid = "filing:" + slug(doc)
            await g.insert.facts({
                "entities": [{"id": fid, "type": "Filing", "name": f["name"], "properties": {"doc": doc, "fiscal_year": fy}}],
                "relations": [{"from_entity": cid, "type": "FILED", "to_entity": fid, "event_time": when}],
            }, **g_kw)
            filed.append({"doc": doc, "name": f["name"], "fiscal_year": fy})

            # figures, one source per statement page
            seen = set()
            for kind in ("income", "balance", "cashflow"):
                st = f["statements"].get(kind) or {}
                cand = list(dict.fromkeys((st.get("primary") or []) + statement_heads(pages, kind) + (st.get("pages") or [])))[:4]
                for p in cand:
                    found = {k: v for k, v in read_statement(pages[p], kind).items() if k not in seen}
                    if not found:
                        continue
                    seen |= set(found)
                    ents, rels = [], []
                    for key, row in found.items():
                        mid = f"metric:{slug(name)}-{key.replace('_', '-')}"
                        ents.append({"id": mid, "type": "Metric", "name": f"{name} {LABEL[key].lower()}", "properties": {"key": key}})
                        rels.append({"from_entity": cid, "type": "TRACKS", "to_entity": mid})
                        for year, v in row["values"].items():
                            fgid = f"figure:{slug(name)}-{key.replace('_', '-')}-fy{year}"
                            aid = "amount:" + slug(f"{v:.1f}")
                            ents += [{"id": fgid, "type": "Figure", "name": f"{name} {LABEL[key].lower()} FY{year}", "properties": {"key": key, "fiscal_year": year}},
                                     {"id": aid, "type": "Amount", "name": money(v), "properties": {"usd_m": round(v, 3)}}]
                            ev = [{"source_id": f"{doc}#p{p + 1}", "quote": row["quote"]}]
                            rels += [{"from_entity": fgid, "type": "FOR_METRIC", "to_entity": mid},
                                     {"from_entity": fgid, "type": "VALUE", "to_entity": aid, "event_time": when,
                                      "properties": {"doc": doc, "page": p, "usd_m": round(v, 3)}, "evidence": ev}]
                            fig_meta[fgid] = (key, year)
                    res = await g.insert.text(pages[p].replace("\x00", " "), source_id=f"{doc}#p{p + 1}", event_time=when,
                                              facts={"entities": ents, "relations": rels}, metadata={"doc": doc, "page": p}, **g_kw)
                    for r in res.relations:
                        if r.type == "VALUE":
                            fig_rel[r.from_entity] = r.id

            # risk register: the same source each year; what this filing no longer states is retired
            risk_pages = find_risk_pages(pages, f)
            if risk_pages:
                hits = risk_hits(pages, risk_pages)
                text = "\n\n".join(pages[p] for p in risk_pages).replace("\x00", " ")
                ents = [{"id": "risktopic:" + slug(t), "type": "RiskTopic", "name": t, "aliases": RISKS[t][:3]} for t in hits]
                rels = [{"from_entity": cid, "type": "DISCLOSES", "to_entity": "risktopic:" + slug(t), "event_time": when,
                         "properties": {"doc": doc, "page": h["page"], "mentions": h["count"]},
                         "evidence": [{"source_id": f"{slug(name)}:risk-factors", "quote": h["quote"][:300]}]} for t, h in hits.items()]
                res = await g.insert.text(text, source_id=f"{slug(name)}:risk-factors", replace_source=True, event_time=when,
                                          facts={"entities": ents, "relations": rels}, metadata={"doc": doc}, **g_kw)
                d = res.source_diff
                risk_events.append({"doc": doc, "fiscal_year": fy, "hits": hits,
                                    "added": d.added if d else [], "retired": d.retired if d else [], "kept": d.kept if d else []})

        # history of every figure. A restated number is a second VALUE relation: supersede retired the first one
        # (nothing deleted), so listing with include_invalidated gives every number ever reported, and each
        # relation's versions show which filings stated it.
        figures = defaultdict(dict)
        for fgid in sorted(fig_rel):
            key, year = fig_meta[fgid]
            rels = (await g.relations.list(from_entity=fgid, type="VALUE", include_invalidated=True, limit=50)).items
            hist = []
            for r in rels:
                docs = []
                for v in await g.relations.versions(r.id, newest_first=False):
                    pr = v.properties or {}
                    if pr.get("doc") and all(d["doc"] != pr["doc"] for d in docs):
                        docs.append({"doc": pr["doc"], "page": pr.get("page")})
                hist.append({"id": r.id, "usd_m": (r.properties or {}).get("usd_m"), "stated_in": docs,
                             "current": r.is_current, "event_time": str(r.event_time or "")})
            hist.sort(key=lambda h: (h["current"], h["event_time"]))
            cur = next((h for h in hist if h["current"]), None)
            certified = None
            if cur and len(hist) == 1 and len(cur["stated_in"]) >= 2:
                c = await g.relations.certify(cur["id"], by=f"stated the same in {len(cur['stated_in'])} annual reports")
                certified = c.certified_by
            for h in hist:
                h.pop("id"); h.pop("event_time")
            figures[key][year] = {"history": hist, "restated": len(hist) > 1, "certified": certified}

        # relation ids -> topic names for the risk diffs
        rel_topic = {}
        for r in (await g.relations.list(from_entity=cid, type="DISCLOSES", include_invalidated=True, limit=1000)).items:
            rel_topic[r.id] = r.to_entity.split(":", 1)[1]
        names = {slug(t): t for t in RISKS}
        for e in risk_events:
            for k in ("added", "retired", "kept"):
                e[k] = sorted({names.get(rel_topic.get(i, ""), None) for i in e[k]} - {None})

        report = await g.check_answerable(f"What revenue did {name} report, and which risk factor does it disclose?",
                                          terms=[name, "revenue", "risk"])
        exported = await g.export_facts()
    return {
        "company": name, "aliases": aliases, "filings": filed, "figures": figures, "risks": risk_events,
        "answerable": {"verdict": report.verdict, "missing": report.missing},
        "graph": {"entities": len(exported.get("entities", [])), "relations": len(exported.get("relations", []))},
    }


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=str(ROOT / "web/public/data/product"))
    ap.add_argument("--only", default="")
    add_store_args(ap)
    a = ap.parse_args()
    if not getattr(a, "graphs", None):
        a.graphs = str(ROOT.parent / "graphs")
    cat = json.load(open(ROOT / "web/public/data/catalog.json"))
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    index = []
    for c in cat["companies"]:
        if a.only and c["name"] != a.only:
            continue
        tenk = sorted([f for f in cat["filings"] if f["company"] == c["name"] and f["doc_type"] == "10k"], key=lambda f: f["fiscal_year"])
        if not tenk:
            continue
        print("building", c["name"], len(tenk), flush=True)
        data = await build_company(c["name"], c["aliases"], tenk, a)
        (out / f"{slug(c['name'])}.json").write_text(json.dumps(data, default=str))
        f = [x for v in data["figures"].values() for x in v.values()]
        index.append({"company": c["name"], "slug": slug(c["name"]), "filings": len(tenk),
                      "years": [tenk[0]["fiscal_year"], tenk[-1]["fiscal_year"]], "figures": len(f),
                      "certified": sum(1 for x in f if x["certified"]), "restated": sum(1 for x in f if x["restated"]),
                      "risk_changes": sum(len(e["added"]) + len(e["retired"]) for e in data["risks"][1:])})
    if not a.only:
        (out / "index.json").write_text(json.dumps(index))


if __name__ == "__main__":
    asyncio.run(main())
