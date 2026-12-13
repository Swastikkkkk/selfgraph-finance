"""Demo: ask one question, see the filing the graph routes to, the statements and sections it needs, and the
cited pages. Same ranking as evaluate.py.
Usage: python selfgraph_rag/ask.py "What is the FY2018 capital expenditure amount for 3M?"
"""
import argparse, asyncio
from pathlib import Path

from evaluate import Router, graph_steps, passage_hits
from ontology import sections_for, statements_for
from statements import KINDS
from stores import add_store_args


async def main(q: str, graphs: Path, a):
    async with Router(graphs, a) as r:
        docs, company = await r.filings_for(q, 2)
        print(f"company:   {company or '(none named, searched all filings)'}")
        print(f"filing:    {docs[0]}" + (f"  (next: {docs[1]})" if len(docs) > 1 else ""))
        kinds, secs = statements_for(q), sections_for(q)
        print(f"needs:     {', '.join(KINDS[k] for k in kinds) or '(no statement)'}")
        print(f"sections:  {', '.join(secs) or '(none named)'}\n")
        ranked, why = await graph_steps(r, q, docs, await passage_hits(r, q, docs, 20, a), a)
        for i, (d, p) in enumerate(ranked[:5], 1):
            w = why.get((d, p))
            tag = "  statement page" if w == "statement" else (f"  in {w}" if w else "")
            print(f"{i}. [{d} p.{p + 1}]{tag}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("question", nargs="+")
    ap.add_argument("--graphs", default=str(Path(__file__).resolve().parent.parent / "graphs"))
    add_store_args(ap)
    a = ap.parse_args()
    asyncio.run(main(" ".join(a.question), Path(a.graphs), a))
