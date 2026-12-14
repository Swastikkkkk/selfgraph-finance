# selfgraph-finance

**Research SEC filings with a graph you can check.** SelfGraph Finance reads 84 SEC filings from 32 companies into SelfGraph graphs. Ask a question and it walks you to the right filing and page, with the path shown. Open a company and see every figure it reported, which numbers a later report restated, and how its risk factors changed from one report to the next. Every number links to the page it came from.

**Try it: [selfgraph-finance.vercel.app](https://selfgraph-finance.vercel.app)**. Retrieval runs in your browser with no key ([how the hosted site differs from the local run](web/README.md)).

Entry for HydraDB's *Prove It* hackathon: build on [SelfGraph](https://github.com/hydra-db/selfgraph), pick an industry, beat vector RAG on a public benchmark.

## The product

**Research.** Ask "What was Adobe's free cash flow in FY2017?". The catalog graph finds Adobe, walks `FILED` to the 2017 10-K, `HAS_STATEMENT` to the cash flow statement, and searches only inside that filing. When the question names a figure the company graph holds, the answer opens with it as a graph fact: free cash flow $2.7B, operating cash flow minus capital expenditure ($2,912.9M and $178.1M), Adobe 2017 10-K p.61. Below it are the key lines from the cited pages and the page itself with the matched words marked. For a written answer, bring any OpenAI-compatible endpoint; its citations are checked against the pages.

**What changed.** Each company is its own SelfGraph namespace. Every line item read from the income statement, balance sheet and cash flow statement is a `VALUE` relation with `max_count` 1 and `contradiction="supersede"`. When a later annual report gives a different number for the same year, the old value is retired, not deleted, and `relations.versions` returns both, each cited to its page. When two reports state the same number, `relations.certify` marks it certified. Across 31 companies and 64 annual reports the graph holds 1,127 figures, 217 certified and 4 restated:

| Restatement | first reported | later reported |
|---|---|---|
| Adobe total assets, FY2016 | $12,707.1M (2016 10-K) | $12,697.2M (2017 10-K) |
| Adobe total liabilities, FY2016 | $5,282.3M (2016 10-K) | $5,272.4M (2017 10-K) |
| Amazon operating cash flow, FY2017 | $18,434M (2017 10-K) | $18,365M (2019 10-K) |
| American Water Works operating income, FY2019 | $1,170M (2020 10-K) | $1,214M (2021 10-K) |

**Risk factors, report by report.** Item 1A is one source per company, re-inserted from each annual report with `replace_source`, so SelfGraph's source diff lists the risks a report added and the ones it stopped naming. Adobe's 2017 10-K adds artificial intelligence; its 2022 10-K adds China, inflation, the pandemic, Russia and Ukraine and supply chain, and drops debt and leverage. Item 1A is found in 62 of the 64 annual reports.

**Add a company.** Type a ticker, or upload an annual report PDF, and a Python function on Vercel (`web/api/live.py`) splits it into pages, finds the statements and Item 1A, and builds the same company graph with SelfGraph in a few seconds. With Adobe's 2022 statement pages it returns revenue of $12,868M, $15,785M and $17,606M for FY2020 to FY2022, and each figure opens its page. By ticker it pulls the latest 10-Ks from SEC EDGAR: NVDA builds in about 4 seconds, with revenue of $27.0B, $60.9B, $130B and $216B for FY2023 to FY2026. SEC needs a contact in the request, which the deployment reads from `SEC_USER_AGENT`.

Before each company graph is exported, `check_answerable` runs on it, and the page shows the result.

Also in the repo:
- **Ask** (`selfgraph_rag/ask.py`): the same routing from the command line, with the path and cited pages.
- **Explore** (`demo/explorer/`): all 150 benchmark questions, SelfGraph's path and top pages next to vector RAG's, with the gold page marked.
- **Answer** (`kaggle/answer_v2.py`): a free open model writes the answer from the cited pages only.

## Limitations and fixes

What broke while building it, and what is still open. The same list is on the site's Method page.

| Problem | Status | What happened |
|---|---|---|
| HydraDB lookups stalled on large graphs | Fixed | Lookups by a list of ids scanned the whole label. `IndexedHydraDBStore` sends one indexed lookup per id. |
| Every filing in one database | Fixed | Lookups for one filing touched all the others. Each filing now has its own tenant scope. |
| Statement tables misread | Fixed | Dot leaders (Adobe 2015), oldest-first year columns (Amazon) and labels like "(PP&E)" or "attributable to 3M" broke the figure parser. When the statement index misses a statement, its heading is found on the page instead. |
| Risk factors not found | Mostly fixed | The section index missed Item 1A in 26 of 64 annual reports. A heading finder that skips contents pages and cross references finds 62. |
| Thin text extraction | Open | No LLM key and no spaCy model here, so free-text extraction runs on SelfGraph's regex tier. Figures come from a table parser instead. |
| New companies need a backend | Fixed | Type a ticker (SEC EDGAR) or upload an annual report PDF, and a Python function builds the same graph. |
| Answers are extracted lines | By design | Key lines are quoted from the cited pages. Bring your own model for a written answer. |
| Benchmark grading is automatic | Open | Answers are graded against the reference answer, which can miss a right answer worded differently. |

## Proof: the benchmark

- **Industry:** finance (SEC 10-K, 10-Q, 8-K filings and earnings releases)
- **Benchmark:** [FinanceBench](https://github.com/patronus-ai/financebench), open set: 150 analyst questions over 84 filings from 32 companies, each with gold evidence pages
- **Setting:** one shared corpus (12,013 pages). No system is told which filing to look in. Every system answers with the same LLM.
- **Headline:** with the same free 7B model, SelfGraph answers 61% of questions right against 35% for vector RAG with bge-small embeddings, and 0.61 on the 16 companies its rules were never tuned on.

## No overtuning: how we kept it honest

The routing, statement and section rules were written while reading FinanceBench failures, so we built guards to show the gains are not fit to the test questions. The harness and all of these live in [`benchmark/`](benchmark/README.md).

- **Held-out routing.** 336 new questions from templates written before any were run (company names, tickers and period wordings varied). SelfGraph puts the right filing first on 100% of them; vector RAG 19%, BM25 35%.
- **Company split.** The later rules were written from failures on the first 16 companies only. The other 16 were never looked at. Answer accuracy is 0.608 on the tuned half and 0.606 on the untouched half. Retrieval gains less on the untouched half, and we report that below.
- **No per-question logic.** Nothing in the retrieval code reads a question id, a gold page or a gold answer. Only the scoring code does.
- **Generic synonyms.** The synonym list is standard finance wording, and section names come from the SEC form definitions.
- **Official set, untouched.** FinanceBench's open set is used as published: all 150 questions, no split of our own, none removed.
- **Frozen.** The rules are fixed. `make check` compares any rerun with the numbers in this README.

## Results

Retrieval, 150 questions. `doc@k`: the right filing is in the top k. `page@k`: a gold evidence page is in the top k.

| System | doc@1 | doc@10 | page@1 | page@5 | page@10 | page@20 | MRR |
|---|---|---|---|---|---|---|---|
| Vector RAG (WordLlama embeddings) | 0.207 | 0.467 | 0.040 | 0.073 | 0.113 | 0.147 | 0.059 |
| BM25, no graph | 0.273 | 0.640 | 0.047 | 0.113 | 0.140 | 0.180 | 0.077 |
| BM25 + finance synonyms, no graph | 0.207 | 0.547 | 0.047 | 0.080 | 0.107 | 0.140 | 0.064 |
| SelfGraph routing | 0.900 | 0.953 | 0.160 | 0.340 | 0.467 | 0.587 | 0.250 |
| SelfGraph routing + finance synonyms | 0.900 | 0.953 | 0.160 | 0.447 | 0.620 | 0.753 | 0.296 |
| SelfGraph routing + synonyms + statement graph | 0.900 | 0.953 | 0.547 | 0.713 | 0.767 | 0.853 | 0.623 |
| **SelfGraph full: + section graph** | **0.900** | **0.947** | **0.573** | **0.747** | **0.780** | **0.853** | **0.654** |
| SelfGraph full, every graph on HydraDB | 0.900 | 0.947 | 0.573 | 0.747 | 0.780 | 0.853 | 0.654 |
| SelfGraph routing + dense page ranking (ablation) | 0.853 | 0.947 | 0.107 | 0.273 | 0.420 | 0.533 | 0.192 |
| Hybrid: BM25 + synonyms + WordLlama, fused | 0.240 | - | 0.067 | 0.107 | 0.127 | - | 0.088 |
| Vector RAG (bge-small-en-v1.5)* | 0.453 | - | 0.153 | 0.373 | 0.487 | - | 0.251 |
| Vector RAG (bge-small) + reranker* | 0.707 | - | 0.253 | 0.507 | 0.573 | - | 0.364 |
| SelfGraph full + reranker, fused* | 0.887 | - | 0.513 | 0.747 | 0.827 | - | 0.614 |

\* From the Kaggle run (`kaggle/selfgraph_kaggle.ipynb`, free GPU, `results/kaggle_retrieval.json`). Reranker: BAAI/bge-reranker-v2-m3 over each system's top 30 pages. "Fused" combines the system's order and the reranker's order by reciprocal rank fusion; the reranker order alone is in the next section.

page@10 by question type (vector / BM25 / SelfGraph full):
metrics-generated 0.00 / 0.00 / **0.96**, domain-relevant 0.06 / 0.12 / **0.78**, novel-generated 0.28 / 0.30 / **0.60**.

What the table says:
- Against a real dense baseline (bge-small) with a cross-encoder reranker on top, SelfGraph still finds the gold page first 2.3x as often (0.573 vs 0.253) and in the top 10 for 78% vs 57%. The graph needs no GPU and no model.
- Flat retrieval loses on **which filing**: a 3M FY2018 question pulls 3M's 2022 10-K, or another company's cash flow page. The graph puts the right filing first for 90% of questions vs 21-27% flat.
- Once the filing is right, the **statement graph** puts the income statement, balance sheet or cash flow statement the question needs at the top, and the **section graph** points narrative questions at the part of the filing that answers them (MD&A for "what drove the change", Item 1 for "what does the company sell", the cover page for listed securities). The gold page is ranked first for 57% of questions (vector RAG: 4%).
- The finance synonyms only help **inside** the routed filing. In a flat index they hurt (BM25 0.140 → 0.107), because generic line-item words match every filing.

### Is it really the graph? Four checks

**1. Same statement step, no graph.** The baselines get the exact same "move statement pages to the top" step, applied to whatever filing they retrieved (`--statements`). It barely moves them, because they are looking in the wrong filing:

| page@10 | without | with statement step |
|---|---|---|
| Vector RAG | 0.113 | 0.133 |
| BM25 | 0.140 | 0.140 |
| SelfGraph | 0.620 | **0.767** |

The section step needs a routed filing to look inside, so the flat baselines have no equivalent of it.

**2. Held-out routing.** The routing rules were written while looking at FinanceBench, so they could be overfit. `evaluation/heldout_routing.py` writes 336 new questions from templates (4 per filing, varied company names, tickers and period wording, seed 7) and checks whether each system puts the right filing first:

| right filing first | 10-K | 10-Q | 8-K | Earnings | all |
|---|---|---|---|---|---|
| Vector RAG | 0.20 | 0.13 | 0.08 | 0.38 | 0.194 |
| BM25 | 0.36 | 0.03 | 0.33 | 0.63 | 0.345 |
| **SelfGraph** | **1.00** | **1.00** | **1.00** | **1.00** | **1.000** |

**3. Can an answer be written from the top 5 pages?** `evaluation/answer_support.py` takes every number in FinanceBench's gold evidence text (years and small numbers left out) and checks how many appear in each system's top 5 pages. No LLM involved, 136 questions with figures:

| | figures found | questions with 80%+ of figures |
|---|---|---|
| Vector RAG | 11% | 8% |
| BM25 | 15% | 13% |
| SelfGraph routing + synonyms | 51% | 40% |
| SelfGraph + statement graph | 81% | 77% |
| **SelfGraph full** | **85%** | **81%** |

**4. Tuned on half the companies, tested on the other half.** The section step and the stricter statement titles were written while reading failures from the first 16 companies only (alphabetical, 3M to Costco). The other 16 (Foot Locker to Walmart) were not looked at. `evaluation/company_split.py`:

| | tuned page@1 | tuned page@10 | untouched page@1 | untouched page@10 |
|---|---|---|---|---|
| Previous version (statement graph, before this round) | 0.456 | 0.772 | 0.479 | 0.690 |
| **SelfGraph full** | **0.620** | **0.835** | **0.521** | **0.718** |
| Vector RAG | 0.000 | 0.051 | 0.085 | 0.183 |
| Vector RAG (bge-small)* | 0.152 | 0.468 | 0.155 | 0.507 |
| SelfGraph full + reranker, fused* | 0.506 | 0.886 | 0.521 | 0.761 |

The gain holds on the untouched companies, but it is smaller there (+4 points page@1, +3 points page@10 vs +16 and +6), which is what some fit to the tuning half looks like.

### Does a reranker help?

A cross-encoder reranker (bge-reranker-v2-m3) has no FinanceBench tuning, so it is a fair test of whether a general model can do what the hand-written statement and section steps do.

| | page@1 | page@10 | MRR | untouched page@1 | untouched page@10 |
|---|---|---|---|---|---|
| bge-small | 0.153 | 0.487 | 0.251 | 0.155 | 0.507 |
| bge-small + reranker | 0.253 | 0.573 | 0.364 | 0.239 | 0.634 |
| **SelfGraph full** | **0.573** | 0.780 | **0.654** | **0.521** | 0.718 |
| SelfGraph + reranker only | 0.353 | 0.787 | 0.493 | 0.324 | 0.775 |
| SelfGraph + reranker, fused | 0.513 | **0.827** | 0.614 | **0.521** | 0.761 |

The headline stays SelfGraph full, without the reranker. We had planned to report the fused version as the main row. We don't, because it trades rank 1 for top 10: it gains 4.7 points page@10 and loses 6 points page@1, and an answer model reads the first pages hardest. The reranker alone does worse at rank 1 than the graph's own statement and section steps (0.353 vs 0.573), which says those steps carry structure a general reranker misses. The fused reranker is still worth having when recall matters: its top-10 gain holds on the untouched companies (+4 points), where the hand-written steps gained only +3.

### Answer accuracy (first run)

A free 7B model (Qwen2.5-7B-Instruct) answered every question from each system's top 5 pages on a Kaggle GPU, and an LLM judge marked each answer against FinanceBench's gold answer. `results/kaggle_answers_v1.json` has the numbers.

| Pages given to the model | accuracy | exact figure match |
|---|---|---|
| Gold evidence pages (ceiling) | 0.667 | 0.393 |
| Vector RAG (WordLlama) | 0.200 | 0.107 |
| Vector RAG (bge-small) | 0.353 | 0.233 |
| BM25 | 0.180 | 0.120 |
| **SelfGraph** | **0.607** | 0.347 |
| SelfGraph + fused reranker | 0.567 | 0.367 |

SelfGraph gets 61% of answers right, 91% of the 67% ceiling, against 35% for bge-small vector RAG and 20% for WordLlama. It holds up on companies the rules were not tuned on: 0.608 on the tuned half, 0.606 on the untouched half (bge-small: 0.29 and 0.42). By question type, SelfGraph scores 0.70 on metrics questions (bge-small 0.36, BM25 0.02), 0.56 on domain questions (0.26) and 0.56 on novel questions (0.44).

The 20% for plain vector RAG is in line with what the FinanceBench paper reports for vector search, so the setup looks sound. The 67% ceiling is held down by the setup, not the pages: each page was cut to 2,500 characters and the same model judged its own answers. `kaggle/answer_v2.py` fixes both (whole pages, a finance prompt, a separate grader and a plain number check) and runs on a free Colab or Kaggle GPU.

### Cost and latency per question

| | retrieval p50 | retrieval p95 | LLM or GPU in retrieval | answer stage | cost |
|---|---|---|---|---|---|
| Vector RAG (WordLlama) | 0.002 s | 0.003 s | no | same model, same budget | $0 |
| **SelfGraph** | 1.4 s | 3.6 s | no | same model, same budget | $0 |

- Retrieval measured on a 4-core CPU over all 150 questions, logged per question (`secs`) in `results/vector_rag_wordllama.json` and `results/selfgraph_ontology_statements_sections.json`. SelfGraph is slower because it walks the graph and searches inside the routed filing; most of the p95 is the first open of a filing graph.
- Answer stage: every system gives the same free model (Qwen2.5-7B-Instruct) 5 pages of up to 2,500 characters, about 3,200 input tokens and at most 384 output tokens per question. On a free Kaggle T4, answer plus grading took about 17 s per question for SelfGraph (2,521 s for 150). No paid API: $0. At typical hosted prices for a 7B model, the same tokens cost well under $0.001 per question.

## Who it's for

- **Who:** equity research analysts, credit analysts, auditors, buy-side associates and fintech compliance teams. Their day is pulling figures and explanations out of 10-Ks, 10-Qs and earnings releases.
- **The pain:** vector RAG answers with confidence from the wrong year or the wrong company, and an analyst can't put an unchecked number in a model or a memo. Checking means reopening the filing anyway.
- **Why they'd pay:** an analyst's hour costs $100 or more, and filing look-ups take hours a week. SelfGraph Finance shows the filing, statement and page behind each answer, so checking takes one click. It runs on a CPU with no LLM in retrieval, so it can run on-prem, which banks and funds often require.
- **Pricing idea:** a per-seat plan for analysts (around $50 to $100 a month), and a per-query API for fintech apps and data vendors that need cited filing answers.
- **How it reaches them:** start with student investment clubs and small funds (free tier, word of mouth), then sell the API to research and compliance tools that already pay for filing data.

## How it works

```
question ──► catalog graph ──► Company ──FILED──► Filing ──HAS_STATEMENT──► Statement ──► statement pages first
             (names + tickers)                   (year, quarter,  │          (income, balance,
                                                  form, date)     │           cash flow)
                                                                  └─HAS_SECTION──► Section ──► passages inside the
                                                                                  (MD&A, Item 1,     section lifted, then
                                                                                   cover, notes…)    SelfGraph passage search
```

1. **Catalog graph** (`selfgraph_rag/catalog.py`): `Company` entities with ticker aliases (JPM, J&J, KO…), `Filing` entities with fiscal year, quarter, form and date, linked by versioned `FILED` relations.
2. **Statement entities** (`selfgraph_rag/statements.py`): every page is checked for a statement header (income statement, balance sheet, cash flow statement) with a dense block of numbers. Each one becomes a `Statement` entity holding its pages, linked from its filing by `HAS_STATEMENT`. Pages that open with the statement's own title ("Consolidated Statements of Earnings") are marked primary and go before pages that only mention it ("Selected Income Statement Data").
3. **Section entities** (`selfgraph_rag/sections.py`): where each part of the filing starts and ends, from the SEC forms themselves: Form 10-K / 10-Q items (Business, Risk Factors, Legal Proceedings, Market for Equity, MD&A), notes (segments, acquisitions, restructuring, contingencies), MD&A headings (results of operations, liquidity), 8-K items and the cover page. Each becomes a `Section` entity with its pages, linked by `HAS_SECTION`.
4. **Filing graphs** (`selfgraph_rag/build_graph.py`): every page goes in with `insert.text(source_id="DOC#pN")`, so every hit is a cited page. LLM-free extraction (`level="light"`). About 9 minutes for all 84 filings on embedded Kuzu, 31 minutes on a HydraDB node, on 4 CPU cores.
5. **Routing** (`selfgraph_rag/evaluate.py`): find the company the question names, walk `FILED` to its filings, and rank them by the year, quarter, form or date asked about. With no period named, the latest filing wins. Non-GAAP and adjusted figures point to the earnings release. With no company named, every filing graph competes on passage score.
6. **Statement step**: the question is mapped to the statements it needs (named ones like "cash flow statement" first, then metric concepts: capex → cash flow, quick ratio → balance sheet, margin → income statement). The router walks `HAS_STATEMENT` from the chosen filing and puts up to 2 pages per needed statement at the top, primary pages first.
7. **Section step**: the question is mapped to the sections it points to ("what drove" → MD&A, "products", "customers" → Item 1, "registered on an exchange" → cover, "acquisitions" → the acquisitions note). The router walks `HAS_SECTION` and lifts passages inside those pages. For "what drove" questions the explanation goes before the statements. FinanceBench's answer instructions ("if margin is not a useful metric, explain why") are stripped first, since they say how to answer, not where to look.
8. **Finance ontology** (`selfgraph_rag/ontology.py`): question wording mapped to filing wording ("capex" → "purchases of property, plant and equipment"), applied when searching the routed filing's passages.

Everything runs free and locally: no API keys, no LLM calls.

Try one question (full output):

```
$ python selfgraph_rag/ask.py "What is the FY2018 capital expenditure amount for 3M? Use the cash flow statement."
company:   3M
filing:    3M_2018_10K  (next: 3M_2022_10K)
needs:     cash flow statement
sections:  (none named)

1. [3M_2018_10K p.60]  statement page
2. [3M_2018_10K p.46]  statement page
3. [3M_2018_10K p.49]
4. [3M_2018_10K p.65]
5. [3M_2018_10K p.41]
```

## Run it

```bash
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
make eval                    # every retrieval number in this README, from scratch, then checked (benchmark/)
make retrieval               # SelfGraph and the checks on graphs already built, then checked
make check                   # compare results/ with the numbers below (benchmark/expected.json)
make answers                 # answer accuracy, same free LLM for every system (one GPU: Colab T4 or Kaggle)
python3 demo/make_video.py   # renders demo/build/selfgraph-finance-demo.mp4 (Pillow + ffmpeg)
python3 demo/explorer/make_data.py && python3 -m http.server -d demo/explorer 8000
                             # results explorer: every question, its graph path, SelfGraph vs vector RAG top 5
```

### Answer accuracy with a free local model

```bash
ollama pull qwen2.5:7b && ollama serve &
python evaluation/answer_eval.py --model qwen2.5:7b   # answers from the top 5 pages, then an LLM judge
```

It writes `results/answers_*.json` with accuracy per system.

### On HydraDB

Every graph runs on a real HydraDB node, built from HydraDB's public source (v0.5.0, `graph-node`): the routing graph (32 companies, 84 filings, 229 statements, 520 sections) and all 84 page graphs (12,013 pages).

```bash
bash hydradb/build_from_source.sh        # Ubuntu 24.04: apt deps, LAGraph, cargo build
bash hydradb/run_node.sh &               # one local node on bolt://127.0.0.1:7687, telemetry off
export SF_STORE=hydradb HYDRADB_URI=bolt://127.0.0.1:7687 HYDRADB_TOKEN_FILE=hydradb/.hydradb/auth-token
cd selfgraph_rag
for w in 0 1 2 3; do python build_graph.py --financebench ../financebench --data ../data --graphs ../graphs_hydradb --worker $w --workers 4 & sleep 5; done; wait
python evaluate.py --data ../data --graphs ../graphs_hydradb
```

| Store | doc@1 | page@1 | page@10 | MRR | held-out routing | load | evaluate 150 questions |
|---|---|---|---|---|---|---|---|
| Kuzu (embedded) | 0.900 | 0.573 | 0.780 | 0.654 | 1.000 | 9 min | 5 min |
| **HydraDB node** | **0.900** | **0.573** | **0.780** | **0.654** | **1.000** | 31 min | 9 min |

The top 10 pages are identical on all 150 questions. Results: `results/selfgraph_ontology_statements_sections_catalog-hydradb_filings-hydradb.json` and `results/heldout_routing_hydradb.json`.

Two changes made the full load work on HydraDB 0.5 (`selfgraph_rag/stores.py`):
- **Indexed lookups.** SelfGraph checks existing evidence on every insert with `n.target_id IN [several ids]`. HydraDB 0.5 answers a one-value `IN` from its property index but scans every vertex for a longer list, so each insert got slower as the store grew and the first bulk load stalled. `IndexedHydraDBStore` splits those lookups into one indexed query per value and merges the rows (12x faster).
- **One tenant scope per graph.** Lookups still grew with the whole store, because evidence for common entities is shared by name across filings. Each graph now opens its own HydraDB tenant scope (Bolt database `default.scope1.<id>._`), so a filing's lookups only see that filing. Inserts went from about 1.8 s to 0.35 s per page on a loaded node, and the 84 filings loaded in 31 minutes on 4 workers.

## Honest notes

- The main build machine had no Hugging Face access, so the CPU baselines use WordLlama, a small static embedder. bge-small and the reranker were run on a free Kaggle GPU with the same candidate lists and metrics (`kaggle/`). bge-small is the fair dense baseline: SelfGraph leads it by 29 points page@10 (0.780 vs 0.487), and by 21 points even after reranking bge-small.
- The routing rules, the statement mapping and the section mapping were written after reading this set's failures, so they may fit FinanceBench's phrasing. They contain no per-question logic, the synonym list is generic finance vocabulary, and the section names come from the SEC forms. The held-out routing check and the company split above are the guards against overfitting; the company split shows the section step gains less on companies it was not tuned on.
- Statement and section detection are header patterns (plus a number-density test for statements), so some pages are missed and some are picked up wrongly. Section spans are capped at 12 pages for items and 4 for notes.
- The answer-support check counts figures, not correct answers. The LLM answer run above is the real answer metric; it graded answers with the same model that wrote them, so the exact percentages are rough, though every setup was graded the same way.
- The graph knows each filing's company and period from FinanceBench's document metadata. That structure is what the graph contributes; flat RAG has no place to keep it.

## License

Apache-2.0, same as SelfGraph.
