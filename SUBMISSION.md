# Submission text (draft)

Ready-to-paste answers for the Prove It form. The fields follow HydraDB's earlier hackathon form; check them against the official form before pasting.

**Project name**
SelfGraph Finance

**One-line description**
SelfGraph routes each FinanceBench question through a company → filing → statement and section graph on a HydraDB node, and finds the right evidence page in the top 10 for 78% of questions vs 49% for vector RAG with bge-small embeddings (57% with a reranker on top).

**Industry and benchmark**
Finance. FinanceBench open set (Patronus AI): 150 analyst questions over 84 SEC filings and earnings releases from 32 companies, with gold evidence pages.

**Problem**
Financial questions are tied to one company and one period ("3M's FY2018 capex", "J&J's Q2 2023 margin"). A flat vector index over thousands of filing pages has no idea which filing a question is about, so it returns the right line item from the wrong year or the wrong company. On FinanceBench, vector RAG puts the right filing first for only 21% of questions.

**What we built**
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

**Answer accuracy (free 7B model, top 5 pages, LLM judge)**: gold pages 0.67, bge-small vector RAG 0.35, WordLlama vector RAG 0.20, SelfGraph (pending).

**How it uses SelfGraph and HydraDB**
Entities, aliases, properties and versioned relations in SelfGraph hold the company, filing, statement and section structure; `neighbors` walks Company → Filing → Statement and Filing → Section; passage search with `source_id` per page gives cited evidence. Each graph is a namespace, and the store is pluggable through SelfGraph. Every graph runs on a HydraDB node built from HydraDB's public source: the routing graph (32 companies, 84 filings, 229 statements, 520 sections) and all 84 page graphs (12,013 pages), each in its own HydraDB tenant scope. Results are identical to the Kuzu run: the same top 10 pages on all 150 questions and 100% held-out routing. Getting the full load to work meant splitting SelfGraph's multi-value lookups so HydraDB 0.5 uses its property index, and giving each filing its own tenant scope; the 12,013 pages then loaded in 31 minutes on 4 CPU cores.

**Tech stack**
Python, SelfGraph 0.3.0, HydraDB 0.5 (built from source; Kuzu embedded as a second store), PyMuPDF, rank-bm25, WordLlama. The core system needs no API keys, no LLM calls and runs on a laptop CPU. Baselines and the optional reranker ran on a free Kaggle GPU (sentence-transformers, bge-small-en-v1.5, bge-reranker-v2-m3).

**Honest limits**
- Answer accuracy with a free 7B model (Qwen2.5-7B): 67% with the gold pages, 35% with bge-small vector RAG, 20% with WordLlama vector RAG. SelfGraph's answer score is still running. The first run graded answers with the same model that wrote them; the v2 script uses a separate grader.
- The routing, statement and section rules were written while reading FinanceBench failures. The section step gains less on the 16 companies it was not tuned on (+3 points top 10) than on the 16 it was (+6).

**Links**
- Repo: https://github.com/Swastikkkkk/selfgraph-finance
- Demo video: (add link)

**Team**
Swastik Dutt: everything.
