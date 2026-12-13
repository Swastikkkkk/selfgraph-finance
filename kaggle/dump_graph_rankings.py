"""Saves each question's full SelfGraph ranking (routed filings, ranked pages) for the Kaggle bundle.
Usage: python kaggle/dump_graph_rankings.py  (after build_graph.py; writes kaggle/graph_rankings.json)"""
import asyncio, json, sys, argparse
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "selfgraph_rag"))
import evaluate as ev
from stores import add_store_args
async def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--k", type=int, default=50); add_store_args(ap)
    a = ap.parse_args([])
    a.no_ontology=False; a.no_statements=False; a.no_sections=False; a.section_boost=0.5
    qs = [json.loads(l) for l in open(ROOT / "data/questions.jsonl")]
    out = []
    async with ev.Router(ROOT / "graphs", a) as r:
        for q in qs:
            docs, company = await r.filings_for(q["question"], 2)
            hits = await ev.passage_hits(r, q["question"], docs, 50, a)
            ranked, why = await ev.graph_steps(r, q["question"], docs, hits, a)
            secs = await r.sections(docs[0]) if docs else {}
            nb = await r.cat.neighbors(ev.filing_id(docs[0]), depth=1, types=["HAS_STATEMENT"], limit=10) if docs else None
            st = {e.entity.properties["kind"]: [e.entity.properties["pages"], e.entity.properties.get("primary") or []] for e in nb.neighbors if e.entity.type=="Statement"} if nb else {}
            out.append({"id": q["id"], "docs": docs, "company": company, "hits": hits, "ranked": ranked, "secs": secs, "st": st})
    json.dump(out, open(ROOT / "kaggle/graph_rankings.json","w"))
asyncio.run(main())
