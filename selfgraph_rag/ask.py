"""Demo: ask one question, see the filing the graph routes to and the cited pages it returns.
Usage: python selfgraph_rag/ask.py "What is the FY2018 capital expenditure amount for 3M?"
"""
import asyncio, sys
from pathlib import Path

from evaluate import Router
from ontology import expand


async def main(q: str, graphs: Path):
    async with Router(graphs) as r:
        docs, company = await r.filings_for(q, 2)
        print(f"company: {company or '(none named, searched all filings)'}")
        print(f"routed filings: {', '.join(docs)}\n")
        for d, p, s in (await r.pages(expand(q), docs[0], 5)):
            print(f"[{d} p.{p + 1}] score {s:.2f}")


if __name__ == "__main__":
    asyncio.run(main(" ".join(sys.argv[1:]), Path(__file__).resolve().parent.parent / "graphs"))
