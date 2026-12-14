# Submission: SelfGraph Finance, HydraDB Prove It

Everything for the Prove It form: the checklist and every link first, then the answers ready to paste.

## Submission checklist (as of Dec 14, 2026, evening IST)

Deadline: Tue Dec 15, 9:00 AM IST. Submission is a Google Form, not out yet as of Dec 14; check its fields against the answers below before pasting.

**Links**
- Live site: https://selfgraph-finance.vercel.app
- Repo (public, Apache-2.0): https://github.com/Swastikkkkk/selfgraph-finance
- Benchmark harness: https://github.com/Swastikkkkk/selfgraph-finance/tree/main/benchmark (run every number with `make eval`; `make retrieval` and `make check` for a quick rerun)
- Baselines: https://github.com/Swastikkkkk/selfgraph-finance/tree/main/baseline
- Evaluation scripts: https://github.com/Swastikkkkk/selfgraph-finance/tree/main/evaluation
- Walkthrough video (screen plus face, own voice, 2:54): https://selfgraph-finance.vercel.app/video/walkthrough.mp4
- Launch video, 16:9: https://selfgraph-finance.vercel.app/video/launch-16x9.mp4
- Launch video, 9:16: https://selfgraph-finance.vercel.app/video/launch-9x16.mp4
- SelfGraph: https://github.com/hydra-db/selfgraph (selfgraph 0.3.0)
- HydraDB: https://github.com/hydra-db/hydradb (built from source, 0.5.0)
- Benchmark data: https://github.com/patronus-ai/financebench

**Done**
- [x] Built on HydraDB and SelfGraph, finance industry, beats vector RAG on FinanceBench with the same text and the same LLM
- [x] Accuracy, cost and latency per question, all rerun by `make eval`
- [x] Deployed site people can use: https://selfgraph-finance.vercel.app
- [x] Repo folder with the benchmark harness (`benchmark/`, `baseline/`, `evaluation/`, `kaggle/`)
- [x] Public repo, Apache-2.0
- [x] No overtuning: rules checked on 16 companies they were never tuned on, and on 336 new questions
- [x] Technical walkthrough: screen plus face, own voice, what was built, what broke and how it was fixed
- [x] Launch video for social, 16:9 and 9:16

**Left**
- [ ] Upload the walkthrough to YouTube (unlisted) or Loom if the form asks for one of those, and put that link in the form
- [ ] Post the launch video on X or LinkedIn and add the post link to the form
- [ ] Fill the Google Form once it is out, pasting from this file
- [ ] Optional, +50: a merged or open PR to SelfGraph (https://github.com/hydra-db/selfgraph)
- [ ] Optional, +50: an X article about the build
- [ ] Optional: Colab `answer_v2` run (`kaggle/answer_v2_colab_paste.py`) to add v2 answer scores

**Judging** (equal weight): engineering (real gain over a fair RAG baseline, a graph doing work a vector index can't, numbers that rerun) and go-to-market (who needs it, would they pay). Prizes 500, 250 and 150, plus the two +50 bonuses.

## Form answers

**Project name**
SelfGraph Finance

**Live site**
https://selfgraph-finance.vercel.app

**Repo**
https://github.com/Swastikkkkk/selfgraph-finance

**One-line description**
Research SEC filings with a graph you can check: ask a question and SelfGraph Finance shows the path it took (company, filing, statement or section, page) and the cited pages; open a company and see every figure it reported, the numbers a later report restated, and how its risk factors changed. With the same free 7B model it answers 61% of FinanceBench questions right vs 35% for vector RAG with bge-small, and finds the gold page in the top 10 for 78% vs 49%.

**Industry and benchmark**
Finance. FinanceBench open set (Patronus AI): 150 analyst questions over 84 SEC filings and earnings releases from 32 companies, with gold evidence pages.

**Problem**
Financial questions are tied to one company and one period ("3M's FY2018 capex", "J&J's Q2 2023 margin"). A flat vector index over thousands of filing pages has no idea which filing a question is about, so it returns the right line item from the wrong year or the wrong company. On FinanceBench, vector RAG puts the right filing first for only 21% of questions.

**What we built**
- The product, live at https://selfgraph-finance.vercel.app:
  - Research: ask a question, the graph routes it to the filing and statement or section, and the answer opens with a graph fact when it names a figure (Adobe FY2017 free cash flow, $2.7B, from operating cash flow $2,912.9M minus capex $178.1M, 2017 10-K p.61), then the key lines and the cited page with matches marked. Retrieval runs in the browser with no key.
  - What changed: one SelfGraph namespace per company. Each figure is a versioned VALUE relation (max_count 1, supersede), so a restated number keeps both versions with their pages, and figures two reports agree on are certified with relations.certify. 1,127 figures, 217 certified, 4 restatements found (Adobe FY2016 total assets $12,707.1M to $12,697.2M and total liabilities $5,282.3M to $5,272.4M, Amazon FY2017 operating cash flow $18,434M to $18,365M, American Water Works FY2019 operating income $1,170M to $1,214M).
  - Risk factors report by report: Item 1A re-inserted per report with replace_source, and SelfGraph's source diff lists risks added and dropped. Found in 62 of 64 annual reports.
  - Add a company: upload an annual report PDF and a Python function on Vercel builds the same graph in a few seconds.
  - Method page with a Limitations and fixes table, and the Benchmark page.
- In the repo: `ask.py` for the same routing on the command line, the explorer with all 150 benchmark questions next to vector RAG, and `answer_v2.py` for answers from the cited pages with a free open model.
- A catalog graph in SelfGraph: Company entities with ticker aliases, Filing entities with fiscal year, quarter, form and date, linked by FILED relations, Statement entities (income statement, balance sheet, cash flow statement) linked by HAS_STATEMENT, and Section entities (MD&A, Item 1 Business, risk factors, legal proceedings, the cover page, notes on segments, acquisitions and restructuring) linked by HAS_SECTION.
- One SelfGraph graph per filing, with every page inserted as cited text, built LLM-free.
- A router that finds the company named in the question, walks FILED to its filings and ranks them by the period asked about, then walks HAS_STATEMENT to put the statement the question needs first and HAS_SECTION to lift the part of the filing it points to ("what drove the margin change" → MD&A), then searches the filing's passages with finance synonyms ("capex" → "purchases of property, plant and equipment").
- Baselines on the same corpus and metrics: vector RAG, BM25, BM25 with the same synonyms, and both baselines with the same statement step but no graph.

**Results (retrieval, 150 questions, one shared index of 12,013 pages)**

| System | right filing first | gold page first | gold page in top 10 | MRR |
|---|---|---|---|---|
| Vector RAG (WordLlama) | 0.21 | 0.04 | 0.11 | 0.06 |
| BM25 | 0.27 | 0.05 | 0.14 | 0.08 |
| Vector RAG (bge-small) | 0.45 | 0.15 | 0.49 | 0.25 |
| Vector RAG (bge-small) + reranker | 0.71 | 0.25 | 0.57 | 0.36 |
| **SelfGraph** | **0.90** | **0.57** | 0.78 | **0.65** |
| SelfGraph + reranker, fused | 0.89 | 0.51 | **0.83** | 0.61 |

- bge-small and the reranker (bge-reranker-v2-m3) were run on a free Kaggle GPU over the same corpus; the notebook is in the repo. The headline is SelfGraph without the reranker: the fused reranker adds 5 points to the top 10 but costs 6 points at rank 1.

- Same statement step without the graph: vector 0.11 → 0.13, BM25 0.14 → 0.14. The gain comes from finding the right filing.
- Tuned on 16 companies, tested on the other 16: gold page in top 10 0.84 on the tuned half, 0.72 on the untouched half (previous version: 0.77 and 0.69).
- Held-out routing on 336 new templated questions: right filing first 100% (vector 19%, BM25 35%).
- Figures from the gold evidence found in the top 5 pages: 85% (vector 11%, BM25 15%).
- Gold page in top 10 on metrics questions: 0.96 (vector 0.00).

**Answer accuracy (free 7B model, top 5 pages, LLM judge)**: SelfGraph 0.61 (91% of the 0.67 gold-page ceiling), bge-small vector RAG 0.35, WordLlama vector RAG 0.20, BM25 0.18. Same 0.61 on companies the rules were not tuned on.

**Cost and latency per question**

| | retrieval p50 | retrieval p95 | answer stage | cost |
|---|---|---|---|---|
| Vector RAG (WordLlama) | 0.002 s | 0.003 s | same model, same budget | $0 |
| SelfGraph | 1.4 s | 3.6 s | same model, same budget | $0 |

Retrieval on a 4-core CPU, no LLM or GPU. Answer stage for every system: Qwen2.5-7B, 5 pages, about 3,200 input tokens, about 17 s per question for answer plus grading on a free T4.

**How it uses SelfGraph and HydraDB**
Entities, aliases, properties and versioned relations in SelfGraph hold the company, filing, statement and section structure; `neighbors` walks Company → Filing → Statement and Filing → Section; passage search with `source_id` per page gives cited evidence. Each graph is a namespace, and the store is pluggable through SelfGraph. Every graph runs on a HydraDB node built from HydraDB's public source: the routing graph (32 companies, 84 filings, 229 statements, 520 sections) and all 84 page graphs (12,013 pages), each in its own HydraDB tenant scope. Results are identical to the Kuzu run: the same top 10 pages on all 150 questions and 100% held-out routing. Getting the full load to work meant splitting SelfGraph's multi-value lookups so HydraDB 0.5 uses its property index, and giving each filing its own tenant scope; the 12,013 pages then loaded in 31 minutes on 4 CPU cores.

**Go-to-market**
- Who: equity research analysts, credit analysts, auditors, buy-side associates and fintech compliance teams. Their day is "what was X's capex in FY2018, and why did margin move", answered from 10-Ks and 10-Qs.
- Why they'd switch: vector RAG gives a confident number from the wrong year or the wrong company, which is the one mistake an analyst can't ship. SelfGraph shows the path it took (company, filing, statement, page) and cites the page, so every figure can be checked in one click.
- Why they'd pay: an analyst costs $100+ an hour and spends hours a week pulling figures from filings. Research platforms already sell filing search per seat. SelfGraph runs on a CPU with no LLM in retrieval, so serving cost is close to zero and it can run on-prem, which banks and funds often require.
- Pricing: a per-seat plan for analysts (around $50 to $100 a month), and a per-query API for fintech apps and data vendors that need cited filing answers.
- Reach: student investment clubs and small funds first (free tier, word of mouth), then the API for research and compliance tools that already pay for filing data.

**Tech stack**
Python, SelfGraph 0.3.0, HydraDB 0.5 (built from source; Kuzu embedded as a second store), PyMuPDF, rank-bm25, WordLlama. Site: React, Tailwind, Radix and GSAP on Vercel, with a Python function (FastAPI, pypdf, SelfGraph on Kuzu) for Add a company. The core system needs no API keys, no LLM calls and runs on a laptop CPU. Baselines and the optional reranker ran on a free Kaggle GPU (sentence-transformers, bge-small-en-v1.5, bge-reranker-v2-m3).

**Honest limits**
- Figures come from a table parser, not a model, and can miss a row. With no LLM key, SelfGraph's free-text extraction runs on its regex tier.
- Adding a company by ticker depends on SEC EDGAR being up; PDF upload works without it.
- Answer accuracy with a free 7B model (Qwen2.5-7B): 61% for SelfGraph, 67% with the gold pages, 35% with bge-small vector RAG, 20% with WordLlama vector RAG. The run graded answers with the same model that wrote them; the v2 script uses a separate grader.
- The routing, statement and section rules were written while reading FinanceBench failures. The section step gains less on the 16 companies it was not tuned on (+3 points top 10) than on the 16 it was (+6).

**Links**
- Live site: https://selfgraph-finance.vercel.app
- Repo: https://github.com/Swastikkkkk/selfgraph-finance
- Walkthrough video: https://selfgraph-finance.vercel.app/video/walkthrough.mp4
- Launch video: https://selfgraph-finance.vercel.app/video/launch-16x9.mp4 (9:16: https://selfgraph-finance.vercel.app/video/launch-9x16.mp4)

**Team**
Team name: Swastik Dutt (solo, built everything)
