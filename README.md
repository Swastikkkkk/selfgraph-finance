# selfgraph-finance

**SelfGraph beats vector RAG on FinanceBench by finding the right filing first, then the right statement page.**

Entry for HydraDB's *Prove It* hackathon: build on [SelfGraph](https://github.com/hydra-db/selfgraph), pick an industry, beat vector RAG on a public benchmark.

- **Industry:** finance (SEC 10-K, 10-Q, 8-K filings and earnings releases)
- **Benchmark:** [FinanceBench](https://github.com/patronus-ai/financebench), open set: 150 analyst questions over 84 filings from 32 companies, each with gold evidence pages
- **Setting:** one shared corpus (12,013 pages). No system is told which filing to look in.

## Results

Retrieval, 150 questions. `doc@k`: the right filing is in the top k. `page@k`: a gold evidence page is in the top k.

| System | doc@1 | doc@10 | page@1 | page@5 | page@10 | page@20 | MRR |
|---|---|---|---|---|---|---|---|
| Vector RAG (WordLlama embeddings) | 0.207 | 0.467 | 0.040 | 0.073 | 0.113 | 0.147 | 0.059 |
| BM25, no graph | 0.273 | 0.640 | 0.047 | 0.113 | 0.140 | 0.180 | 0.077 |
| BM25 + finance synonyms, no graph | 0.207 | 0.547 | 0.047 | 0.080 | 0.107 | 0.140 | 0.064 |
| SelfGraph routing | 0.887 | 0.940 | 0.153 | 0.327 | 0.453 | 0.573 | 0.239 |
| SelfGraph routing + finance synonyms | 0.887 | 0.940 | 0.153 | 0.433 | 0.607 | 0.740 | 0.285 |
| **SelfGraph routing + synonyms + statement graph** | **0.887** | **0.940** | **0.467** | **0.673** | **0.733** | **0.820** | **0.564** |
| SelfGraph full, routing graph on HydraDB | 0.887 | 0.940 | 0.467 | 0.673 | 0.733 | 0.820 | 0.564 |
| SelfGraph routing + dense page ranking (ablation) | 0.840 | 0.933 | 0.107 | 0.260 | 0.407 | 0.513 | 0.186 |
| Vector RAG (bge-small-en-v1.5) | todo | todo | todo | todo | todo | todo | todo |

page@10 by question type (vector / BM25 / SelfGraph full):
metrics-generated 0.00 / 0.00 / **0.96**, domain-relevant 0.06 / 0.12 / **0.70**, novel-generated 0.28 / 0.30 / **0.54**.

What the table says:
- Flat retrieval loses on **which filing**: a 3M FY2018 question pulls 3M's 2022 10-K, or another company's cash flow page. The graph puts the right filing first for 89% of questions vs 21-27% flat.
- Once the filing is right, the **statement graph** puts the income statement, balance sheet or cash flow statement the question needs at the top. The gold page is ranked first for 47% of questions (vector RAG: 4%).
- The finance synonyms only help **inside** the routed filing. In a flat index they hurt (BM25 0.140 → 0.107), because generic line-item words match every filing.

### Is it really the graph? Three checks

**1. Same statement step, no graph.** The baselines get the exact same "move statement pages to the top" step, applied to whatever filing they retrieved (`--statements`). It barely moves them, because they are looking in the wrong filing:

| page@10 | without | with statement step |
|---|---|---|
| Vector RAG | 0.113 | 0.127 |
| BM25 | 0.140 | 0.140 |
| SelfGraph | 0.607 | **0.733** |

**2. Held-out routing.** The routing rules were written while looking at FinanceBench, so they could be overfit. `evaluation/heldout_routing.py` writes 336 new questions from templates (4 per filing, varied company names, tickers and period wording, seed 7) and checks whether each system puts the right filing first:

| right filing first | 10-K | 10-Q | 8-K | Earnings | all |
|---|---|---|---|---|---|
| Vector RAG | 0.20 | 0.13 | 0.08 | 0.38 | 0.194 |
| BM25 | 0.36 | 0.03 | 0.33 | 0.63 | 0.345 |
| **SelfGraph** | **1.00** | **1.00** | **1.00** | **0.96** | **0.997** |

**3. Can an answer be written from the top 5 pages?** `evaluation/answer_support.py` takes every number in FinanceBench's gold evidence text (years and small numbers left out) and checks how many appear in each system's top 5 pages. No LLM involved, 136 questions with figures:

| | figures found | questions with 80%+ of figures |
|---|---|---|
| Vector RAG | 11% | 8% |
| BM25 | 15% | 13% |
| SelfGraph routing + synonyms | 50% | 38% |
| **SelfGraph full** | **76%** | **67%** |

End-to-end answer accuracy needs an LLM. `evaluation/answer_eval.py` runs it with a free local model through Ollama (see below); it was not run on the build machine, which had no model host.

## How it works

```
question ──► catalog graph ──► Company ──FILED──► Filing ──HAS_STATEMENT──► Statement ──► statement pages first
             (names + tickers)                   (year, quarter,            (income, balance,     then SelfGraph passage
                                                  form, date)                cash flow)            search in the filing
```

1. **Catalog graph** (`selfgraph_rag/catalog.py`): `Company` entities with ticker aliases (JPM, J&J, KO…), `Filing` entities with fiscal year, quarter, form and date, linked by versioned `FILED` relations.
2. **Statement entities** (`selfgraph_rag/statements.py`): every page is checked for a primary statement header (income statement, balance sheet, cash flow statement) with a dense block of numbers. Each one becomes a `Statement` entity holding its pages, linked from its filing by `HAS_STATEMENT`.
3. **Filing graphs** (`selfgraph_rag/build_graph.py`): every page goes in with `insert.text(source_id="DOC#pN")`, so every hit is a cited page. LLM-free extraction (`level="light"`), embedded Kuzu store, about 9 minutes for all 84 filings on 4 CPU cores.
4. **Routing** (`selfgraph_rag/evaluate.py`): find the company the question names, walk `FILED` to its filings, and rank them by the year, quarter, form or date asked about. With no period named, the latest filing wins. With no company named, every filing graph competes on passage score.
5. **Statement step**: the question is mapped to the statements it needs (named ones like "cash flow statement" first, then metric concepts: capex → cash flow, quick ratio → balance sheet, margin → income statement). The router walks `HAS_STATEMENT` from the chosen filing and puts up to 2 pages per needed statement at the top.
6. **Finance ontology** (`selfgraph_rag/ontology.py`): question wording mapped to filing wording ("capex" → "purchases of property, plant and equipment"), applied when searching the routed filing's passages.

Everything runs free and locally: no API keys, no LLM calls.

Try one question:

```
$ python selfgraph_rag/ask.py "What is the FY2018 capital expenditure amount for 3M? Use the cash flow statement."
company:   3M
filing:    3M_2018_10K  (next: 3M_2022_10K)
needs:     cash flow statement

1. [3M_2018_10K p.46]  statement page
2. [3M_2018_10K p.60]  statement page
3. [3M_2018_10K p.49]
4. [3M_2018_10K p.65]
5. [3M_2018_10K p.41]
```

## Run it

```bash
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
./run_all.sh                 # every number in this README
python3 demo/make_video.py   # renders demo/build/selfgraph-finance-demo.mp4 (Pillow + ffmpeg)
```

### Answer accuracy with a free local model

```bash
ollama pull qwen2.5:7b && ollama serve &
python evaluation/answer_eval.py --model qwen2.5:7b   # answers from the top 5 pages, then an LLM judge
```

It writes `results/answers_*.json` with accuracy per system.

### On HydraDB

The routing graph (32 companies, 84 filings, 220 statements) runs on a real HydraDB node, built from HydraDB's public source (v0.5.0, `graph-node`), with the per-filing page graphs on embedded Kuzu:

```bash
bash hydradb/build_from_source.sh        # Ubuntu 24.04: apt deps, LAGraph, cargo build
bash hydradb/run_node.sh &               # one local node on bolt://127.0.0.1:7687, telemetry off
export SF_STORE=hydradb HYDRADB_URI=bolt://127.0.0.1:7687 HYDRADB_TOKEN_FILE=hydradb/.hydradb/auth-token
cd selfgraph_rag
python build_graph.py --financebench ../financebench --data ../data --graphs ../graphs_hydradb --catalog-only
python evaluate.py --data ../data --graphs ../graphs --filing-store kuzu
```

| Catalog store | page graphs | doc@1 | page@1 | page@10 | MRR | held-out routing |
|---|---|---|---|---|---|---|
| Kuzu | Kuzu | 0.887 | 0.467 | 0.733 | 0.564 | 0.997 |
| **HydraDB** | Kuzu | **0.887** | **0.467** | **0.733** | **0.564** | **0.997** |

The top 10 pages are identical on all 150 questions. Results: `results/selfgraph_ontology_statements_catalog-hydradb_filings-kuzu.json` and `results/heldout_routing_catalog-hydradb.json`. The full pipeline also runs with both stores on HydraDB (`--filing-store hydradb`) for the filings loaded there, and `ask.py` returns the same 3M pages.

All 84 page graphs on one node were not practical on this machine: HydraDB 0.5's planner fell back to full vertex scans on SelfGraph's per-insert lookups, so each write got slower as the store grew. The first 160-page filing took 4 minutes and the bulk load then stalled. The page graphs stay on Kuzu until that is fixed.

## Honest notes

- The dense baseline uses WordLlama (a small 256-dimension static embedder) because the build machine had no Hugging Face access. The bge-small row is the fair dense baseline; `run_all.sh` produces it.
- The routing rules and the statement mapping were written after reading this set's failures, so they may fit FinanceBench's phrasing. They contain no per-question logic, the synonym list is generic finance vocabulary, and the held-out routing check above is the guard against overfitting.
- Statement detection is a header pattern plus a number-density test, so a few statement pages are missed and a few schedules are picked up.
- The answer-support check counts figures, not correct answers. `answer_eval.py` is the real answer metric and still has to be run.
- The graph knows each filing's company and period from FinanceBench's document metadata. That structure is what the graph contributes; flat RAG has no place to keep it.

## License

Apache-2.0, same as SelfGraph.
