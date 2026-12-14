"""Export the prebuilt SelfGraph graphs to static JSON for the hosted site (web/).

Reads the catalog graph (companies, filings, statements, sections) and every filing graph's stored chunks,
exactly as SelfGraph's passage search sees them, and writes:
  web/public/data/catalog.json          companies, filings, statement and section pages per filing
  web/public/data/filings/<doc>.json.gz   page texts, plus each chunk's page, length and stem counts (BM25 input)
  web/public/data/benchmark.json        the 150 FinanceBench questions with the Python run's top 10 pages

Usage: python web/scripts/export_graphs.py --graphs graphs --data data --out web/public/data
"""
import argparse, asyncio, gzip, json, logging, sys, warnings
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "selfgraph_rag"))
from catalog import ALIASES  # noqa: E402
from statements import filing_id  # noqa: E402
from stores import add_store_args, open_graph  # noqa: E402
from selfgraph import _ops  # noqa: E402
from selfgraph.retrieval import _chunk_texts, _code_words, _quotable, _token_list  # noqa: E402
from selfgraph.retrieval import L_SOURCE_VERSION  # noqa: E402
from selfgraph.terms import stem  # noqa: E402

warnings.filterwarnings("ignore"); logging.disable(logging.WARNING)


async def filing_chunks(g):
    out, seen = [], set()
    fetch = lambda after, limit: g.store.match_nodes(g.namespace, L_SOURCE_VERSION, id_gt=after, limit=limit)
    async for page in _ops._keyset(fetch):
        versions = {v["id"]: v for v in page if _quotable(v, None)}
        for sv, chunks in (await _chunk_texts(g, g.namespace, list(versions))).items():
            p = int(versions[sv]["source_id"].rsplit("#p", 1)[1])
            for section, text, cid in chunks:
                out.append((cid, p, section, text))
    out.sort()
    rows = []
    for cid, p, section, text in out:
        identity = f"{section}\n{text}"
        toks = _token_list(_code_words(identity))
        counts = Counter(stem(t) for t in toks)
        rows.append({"cid": cid, "page": p, "text": text, "uniq": identity not in seen, "len": len(toks), "tf": counts})
        seen.add(identity)
    return rows


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--graphs", default="graphs"); ap.add_argument("--data", default="data")
    ap.add_argument("--out", default="web/public/data"); ap.add_argument("--only", default=None)
    add_store_args(ap)
    a = ap.parse_args()
    out = Path(a.out); (out / "filings").mkdir(parents=True, exist_ok=True)
    graphs = Path(a.graphs)
    docs = sorted(p.name[len("filing_"):-len(".done")] for p in graphs.glob("filing_*.done"))
    if a.only:
        docs = [d for d in docs if d in a.only.split(",")]

    pages = defaultdict(dict)
    for l in open(Path(a.data) / "pages.jsonl"):
        r = json.loads(l)
        pages[r["doc"]][r["page"]] = r["text"]

    cat = open_graph("catalog", graphs, a)
    async with cat:
        filings, companies, filed = [], {}, {}
        for d in docs:
            nb = await cat.neighbors(filing_id(d), depth=1, limit=100)
            st, sec, comp = {}, {}, None
            for e in nb.neighbors:
                x = e.entity
                if x.type == "Statement":
                    st[x.properties["kind"]] = {"pages": x.properties["pages"], "primary": x.properties.get("primary") or []}
                elif x.type == "Section":
                    sec[x.properties["kind"]] = x.properties["pages"]
                elif x.type == "Company":
                    comp = x
                    companies[x.name] = {"name": x.name, "aliases": list(x.aliases)}
            if comp.name not in filed:
                fn = await cat.neighbors(comp.id, depth=1, types=["FILED"], limit=100)
                filed[comp.name] = {e.entity.properties["doc"]: e.entity for e in fn.neighbors if e.entity.type == "Filing"}
            f = filed[comp.name][d]
            props = f.properties
            filings.append({"doc": d, "name": f.name, "company": comp.name if comp else props.get("company"),
                            **{k: props.get(k) for k in ("doc_type", "fiscal_year", "quarter", "date", "sector")},
                            "n_pages": len(pages[d]), "statements": st, "sections": sec})
        (out / "catalog.json").write_text(json.dumps({"companies": sorted(companies.values(), key=lambda c: c["name"]),
                                                      "filings": filings}))
        print("catalog:", len(companies), "companies,", len(filings), "filings")

    for i, d in enumerate(docs):
        g = open_graph(f"filing_{d}", graphs, a)
        async with g:
            rows = await filing_chunks(g)
        vocab = {}
        chunks = []
        for r in rows:
            tf = [[vocab.setdefault(s, len(vocab)), c] for s, c in r["tf"].items()]
            chunks.append([r["page"], r["len"], int(r["uniq"]), tf])
        text_first = {}
        for j, r in enumerate(rows):
            text_first.setdefault(r["text"], j)
        first = sorted(set(text_first.values()))
        np_ = max(pages[d]) + 1
        doc = {"doc": d, "vocab": list(vocab), "chunks": chunks, "hit_rows": first,
               "pages": [pages[d].get(p, "") for p in range(np_)]}
        (out / "filings" / f"{d}.json.gz").write_bytes(gzip.compress(json.dumps(doc, separators=(",", ":")).encode(), 9, mtime=0))
        print(f"{i + 1}/{len(docs)} {d}: {len(rows)} chunks, {len(vocab)} stems", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
