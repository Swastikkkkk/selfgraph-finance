"""Demo: ask one question, see the filing the graph routes to, the statements it needs and the cited pages.
Usage: python selfgraph_rag/ask.py "What is the FY2018 capital expenditure amount for 3M?"
"""
import argparse, asyncio
from pathlib import Path

from evaluate import Router
from ontology import expand, statements_for
from statements import KINDS
from stores import add_store_args


async def main(q: str, graphs: Path, a):
    async with Router(graphs, a) as r:
        docs, company = await r.filings_for(q, 2)
        print(f"company:   {company or '(none named, searched all filings)'}")
        print(f"filing:    {docs[0]}" + (f"  (next: {docs[1]})" if len(docs) > 1 else ""))
        kinds = statements_for(q)
        print(f"needs:     {', '.join(KINDS[k] for k in kinds) or '(no statement, text search only)'}\n")
        hits = [(d, p) for d, p, _ in await r.pages(expand(q), docs[0], 10)]
        order = {h: i for i, h in enumerate(hits)}
        front = await r.statement_pages(docs[0], kinds, order=order)
        ranked = []
        for h in front + hits:
            if h not in ranked:
                ranked.append(h)
        for i, (d, p) in enumerate(ranked[:5], 1):
            tag = "  statement page" if (d, p) in front else ""
            print(f"{i}. [{d} p.{p + 1}]{tag}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("question", nargs="+")
    ap.add_argument("--graphs", default=str(Path(__file__).resolve().parent.parent / "graphs"))
    add_store_args(ap)
    a = ap.parse_args()
    asyncio.run(main(" ".join(a.question), Path(a.graphs), a))
