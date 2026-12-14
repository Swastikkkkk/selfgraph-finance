# Benchmark harness

Everything needed to rerun the numbers in the main README. Retrieval is free, runs on CPU and needs no API key.

| Command | What it does | Time (4 CPU cores) |
|---|---|---|
| `make eval` | From scratch: clone FinanceBench, ingest 84 filings (12,013 pages), run every baseline, build all graphs, run SelfGraph and its ablations, run the checks, then compare against `expected.json` | a few hours, most of it building graphs |
| `make retrieval` | SelfGraph plus the figure-support and company-split checks on graphs already built, then the comparison | about 7 minutes |
| `make check` | Only the comparison of `results/` against `expected.json` | seconds |
| `make answers` | Answer accuracy: the same free open LLM (Qwen2.5-7B) answers from each system's top 5 pages, then grades itself against the gold answer | needs one free GPU (Kaggle or Colab T4), about 45 minutes per system |

## Files

- `run_all.sh`: the full run, step by step, so each stage can also be run by hand.
- `expected.json`: the numbers the README reports, per results file.
- `check.py`: compares a fresh run with `expected.json` (tolerance 0.005) and exits non-zero on any difference.
- The code it calls: `baseline/` (vector RAG, BM25, hybrid), `selfgraph_rag/` (graph build and retrieval), `evaluation/` (held-out routing, company split, figure support), `kaggle/` (answer stage).

## Benchmark and setting

- FinanceBench open set: 150 questions over 84 filings, each with gold evidence pages. Used as published, with no split of our own and no questions removed.
- One shared corpus for every system. No system is told which filing to look in.
- Same text, same chunks and the same answer model for every system, so the only difference is retrieval.

## Guards against overtuning

These exist because the rules were written while reading FinanceBench failures. They are how you can tell whether the gains are real.

1. **Held-out routing.** `evaluation/heldout_routing.py` writes 336 new questions from templates written before any were run (4 per filing, company names, tickers and period wordings varied, seed 7). SelfGraph puts the right filing first on 100%, vector RAG 19%, BM25 35%.
2. **Company split.** The section step and stricter statement titles were written from failures on the first 16 companies only (3M to Costco). The other 16 (Foot Locker to Walmart) were never looked at. Answer accuracy: 0.608 on the tuned half, 0.606 on the untouched half. Retrieval gains less on the untouched half, and the README says so.
3. **No per-question logic.** Nothing in the code looks at a question id, a gold page or a gold answer. Gold data is read only by the scoring code.
4. **Generic vocabulary.** The synonym list is standard finance wording ("capex" means purchases of property, plant and equipment). Section names come from the SEC form definitions, not from the questions.
5. **Frozen.** Nothing has been tuned on FinanceBench questions since these numbers were recorded in `expected.json`.

## Hosted vs local

The live site serves graphs and page text built by this harness, exported to static files. Its retrieval follows the same routing, statement and section steps in the browser, so results can differ slightly from the Python run. The benchmark numbers come only from the Python run here.
