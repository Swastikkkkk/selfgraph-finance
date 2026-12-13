"""Demo: ask one question, see the filing the graph routes to and the cited pages it returns.
Usage: python selfgraph_rag/ask.py "What is the FY2018 capital expenditure amount for 3M?"
"""
import argparse, asyncio
from pathlib import Path

from evaluate import Router
from ontology import expand
from stores import add_store_args


async def main(q: str, graphs: Path, a):
    async with Router(graphs, a) as r:
        docs, company = await r.filings_for(q, 2)
        print(f"company: {company or '(none named, searched all filings)'}")
        print(f"routed filings: {', '.join(docs)}\n")
        for d, p, s in (await r.pages(expand(q), docs[0], 5)):
            print(f"[{d} p.{p + 1}] score {s:.2f}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("question", nargs="+")
    ap.add_argument("--graphs", default=str(Path(__file__).resolve().parent.parent / "graphs"))
    add_store_args(ap)
    a = ap.parse_args()
    asyncio.run(main(" ".join(a.question), Path(a.graphs), a))
