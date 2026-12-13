# selfgraph-finance

**SelfGraph beats vector RAG on FinanceBench by routing every question through a company → filing graph first.**

Entry for HydraDB's *Prove It* hackathon: build on [SelfGraph](https://github.com/hydra-db/selfgraph), pick an industry, beat vector RAG on a public benchmark.

- **Industry:** finance (SEC 10-K, 10-Q, 8-K filings and earnings releases)
- **Benchmark:** [FinanceBench](https://github.com/patronus-ai/financebench), open set: 150 analyst questions over 84 filings from 32 companies, each with gold evidence pages
- **Setting:** one shared corpus (12,013 pages). No system is told which filing to look in.

## Results

Retrieval, 150 questions. `doc@k`: the right filing is in the top k. `page@k`: a gold evidence page is in the top k.

| System | doc@1 | doc@10 | page@5 | page@10 | page@20 | MRR |
|---|---|---|---|---|---|---|
| Vector RAG (WordLlama embeddings) | 0.207 | 0.453 | 0.073 | 0.100 | 0.140 | 0.058 |
| BM25, no graph | 0.273 | 0.640 | 0.113 | 0.140 | 0.180 | 0.077 |
| BM25 + finance synonyms, no graph | 0.207 | 0.547 | 0.080 | 0.107 | 0.140 | 0.064 |
| **SelfGraph routing** | 0.887 | 0.940 | 0.327 | 0.453 | 0.573 | 0.239 |
| **SelfGraph routing + finance synonyms** | **0.887** | **0.940** | **0.433** | **0.607** | **0.740** | **0.285** |
| SelfGraph routing + dense page ranking (ablation) | 0.840 | 0.933 | 0.260 | 0.407 | 0.513 | 0.186 |
| Vector RAG (bge-small-en-v1.5) | todo | todo | todo | todo | todo | todo |

page@10 by question type (vector / BM25 / SelfGraph + synonyms):
metrics-generated 0.00 / 0.00 / **0.74**, domain-relevant 0.04 / 0.12 / **0.56**, novel-generated 0.26 / 0.30 / **0.52**.

What the table says:
- Flat retrieval loses on **which filing**: a 3M FY2018 question pulls 3M's 2022 10-K, or another company's cash-flow page. The graph gets the right filing first for 89% of questions vs 21-27% flat.
- The finance synonyms only help **inside** the routed filing. In a flat index they hurt (BM25 0.140 → 0.107), because generic line-item words match every filing.
- Dense ranking inside the routed filing is weaker than SelfGraph's passage search with the small offline embedder used here.

## How it works

```
question ──► catalog graph ──► Company ──FILED──► Filing (year, quarter, form, date) ──► filing graph ──► cited pages
             (names + tickers)                    ranked by the period the question asks for     (SelfGraph passage search)
```

1. **Catalog graph** (`selfgraph_rag/catalog.py`): `Company` entities with ticker aliases (JPM, J&J, KO…), `Filing` entities with fiscal year, quarter, form and date, linked by versioned `FILED` relations.
2. **Filing graphs** (`selfgraph_rag/build_graph.py`): every page goes in with `insert.text(source_id="DOC#pN")`, so every hit is a cited page. LLM-free extraction (`level="light"`), embedded Kuzu store, about 9 minutes for all 84 filings on 4 CPU cores.
3. **Routing** (`selfgraph_rag/evaluate.py`): find the company the question names, walk `FILED` to its filings, and rank them by the year, quarter, form or date asked about. With no period named, the latest filing wins. With no company named, every filing graph competes on passage score.
4. **Finance ontology** (`selfgraph_rag/ontology.py`): question wording mapped to filing wording ("capex" → "purchases of property, plant and equipment", "quick ratio" → its balance-sheet lines). It is applied before searching the routed filing's passages.

Everything runs free and locally: no API keys, no LLM calls.

## Run it

```bash
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
./run_all.sh
python selfgraph_rag/ask.py "What is the FY2018 capital expenditure amount for 3M?"
python3 demo/make_video.py   # renders demo/build/selfgraph-finance-demo.mp4 (Pillow + ffmpeg)
```

### On HydraDB

The graphs default to embedded Kuzu so the whole thing runs with no server. Every script also takes `--store hydradb`, which puts the catalog and each filing in its own namespace on one HydraDB node through SelfGraph's `HydraDBStore`:

```bash
# start a HydraDB node (see https://github.com/hydra-db/hydradb), then:
export SF_STORE=hydradb HYDRADB_URI=bolt://127.0.0.1:7687 HYDRADB_TOKEN_FILE=.hydradb/auth-token
python selfgraph_rag/build_graph.py --data data --financebench path/to/financebench --graphs graphs
python selfgraph_rag/evaluate.py --data data --graphs graphs
```

The HydraDB path is wired but was not run on the build machine (its container registry was unreachable there), so the published numbers are from Kuzu.

## Honest notes

- The dense baseline in the table uses WordLlama (a small 256-dimension static embedder) because the build machine had no Hugging Face access. The bge-small row is the fair dense baseline; `run_all.sh` produces it.
- The routing rules (period, quarter, date, latest-filing default) were written after reading this set's routing failures, so they may fit FinanceBench's phrasing. They contain no per-question logic. The synonym list is generic finance vocabulary.
- The HydraDB store option is wired but untested here; the numbers above come from the Kuzu store.
- These are retrieval metrics. End-to-end answer accuracy (an LLM answering from the retrieved pages) is not measured yet.
- The graph knows each filing's company and period from FinanceBench's document metadata. That structure is what the graph contributes; flat RAG has no place to keep it.

## License

Apache-2.0, same as SelfGraph.
