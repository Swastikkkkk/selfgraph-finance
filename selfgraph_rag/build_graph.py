"""Build the SelfGraph graphs: one catalog graph (companies -> filings) and one graph per filing
(every page inserted as a cited source). LLM-free by default (level=light).

Usage: python selfgraph_rag/build_graph.py --financebench PATH --data data --graphs graphs [--worker i --workers n]
"""
import argparse, shutil, asyncio, json, logging, time, warnings
from pathlib import Path


from catalog import catalog_facts, load_filings
from sections import section_facts
from statements import statement_facts
from stores import add_store_args, open_graph

warnings.filterwarnings("ignore")
logging.disable(logging.WARNING)


def safe(t: str) -> str:
    return t.replace("\x00", " ").encode("utf-8", "ignore").decode("utf-8")


async def build_catalog(filings, pages, graphs: Path, a):
    async with open_graph("catalog", graphs, a) as g:
        await g.insert.facts(catalog_facts(filings))
        await g.insert.facts(statement_facts(pages))  # Filing -[HAS_STATEMENT]-> Statement
        await g.insert.facts(section_facts(filings, pages))  # Filing -[HAS_SECTION]-> Section


async def build_filing(doc, pages, graphs: Path, a):
    if (graphs / f"filing_{doc}.done").exists():
        return 0
    async with open_graph(f"filing_{doc}", graphs, a, a.level) as g:
        for p in pages:
            if p["text"]:
                await g.insert.text(safe(p["text"]), source_id=f"{doc}#p{p['page']}",
                                    metadata={"doc": doc, "page": p["page"]})
    (graphs / f"filing_{doc}.done").touch()
    return len(pages)


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--financebench", required=True)
    ap.add_argument("--data", default="data")
    ap.add_argument("--graphs", default="graphs")
    ap.add_argument("--level", default="light")
    ap.add_argument("--worker", type=int, default=0)
    ap.add_argument("--workers", type=int, default=1)
    ap.add_argument("--rebuild-catalog", action="store_true")
    ap.add_argument("--catalog-only", action="store_true", help="build only the catalog (companies, filings, statements)")
    add_store_args(ap)
    a = ap.parse_args()

    data, graphs = Path(a.data), Path(a.graphs)
    graphs.mkdir(parents=True, exist_ok=True)
    pages = [json.loads(l) for l in open(data / "pages.jsonl")]
    by_doc = {}
    for p in pages:
        by_doc.setdefault(p["doc"], []).append(p)
    docs = sorted(by_doc)
    built = graphs / ("catalog" if a.store == "kuzu" else "catalog.done")
    if a.worker == 0 and (a.rebuild_catalog or not built.exists()):
        for old in graphs.glob("catalog*") if a.rebuild_catalog and a.store == "kuzu" else []:
            shutil.rmtree(old) if old.is_dir() else old.unlink()
        await build_catalog(load_filings(Path(a.financebench), set(docs)), pages, graphs, a)
        if a.store != "kuzu":
            built.touch()
        print("catalog built", flush=True)
    if a.catalog_only:
        return
    mine = docs[a.worker::a.workers]
    t0 = time.time()
    for i, d in enumerate(mine, 1):
        n = await build_filing(d, by_doc[d], graphs, a)
        print(f"[w{a.worker}] {i}/{len(mine)} {d} {n} pages {time.time() - t0:.0f}s", flush=True)


if __name__ == "__main__":
    asyncio.run(main())
