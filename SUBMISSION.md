# Submission text (draft)

Ready-to-paste answers for the Prove It form. The fields follow HydraDB's earlier hackathon form; check them against the official form before pasting.

**Project name**
SelfGraph Finance

**One-line description**
SelfGraph routes each FinanceBench question through a company → filing → statement graph, and finds the right evidence page in the top 10 for 73% of questions vs 11% for vector RAG.

**Industry and benchmark**
Finance. FinanceBench open set (Patronus AI): 150 analyst questions over 84 SEC filings and earnings releases from 32 companies, with gold evidence pages.

**Problem**
Financial questions are tied to one company and one period ("3M's FY2018 capex", "J&J's Q2 2023 margin"). A flat vector index over thousands of filing pages has no idea which filing a question is about, so it returns the right line item from the wrong year or the wrong company. On FinanceBench, vector RAG puts the right filing first for only 21% of questions.

**What we built**
- A catalog graph in SelfGraph: Company entities with ticker aliases, Filing entities with fiscal year, quarter, form and date, linked by FILED relations, and Statement entities (income statement, balance sheet, cash flow statement) linked by HAS_STATEMENT.
- One SelfGraph graph per filing, with every page inserted as cited text, built LLM-free.
- A router that finds the company named in the question, walks FILED to its filings and ranks them by the period asked about, then walks HAS_STATEMENT to put the statement the question needs first, then searches the filing's passages with finance synonyms ("capex" → "purchases of property, plant and equipment").
- Baselines on the same corpus and metrics: vector RAG, BM25, BM25 with the same synonyms, and both baselines with the same statement step but no graph.

**Results (retrieval, 150 questions, one shared index of 12,013 pages)**

| System | right filing first | gold page first | gold page in top 10 | MRR |
|---|---|---|---|---|
| Vector RAG | 0.21 | 0.04 | 0.11 | 0.06 |
| BM25 | 0.27 | 0.05 | 0.14 | 0.08 |
| SelfGraph | **0.89** | **0.47** | **0.73** | **0.56** |

- Same statement step without the graph: vector 0.11 → 0.13, BM25 0.14 → 0.14. The gain comes from finding the right filing.
- Held-out routing on 336 new templated questions: right filing first 99.7% (vector 19%, BM25 35%).
- Figures from the gold evidence found in the top 5 pages: 76% (vector 11%, BM25 15%).
- Gold page in top 10 on metrics questions: 0.96 (vector 0.00).

**How it uses SelfGraph and HydraDB**
Entities, aliases, properties and versioned relations in SelfGraph hold the company, filing and statement structure; `neighbors` walks Company → Filing → Statement; passage search with `source_id` per page gives cited evidence. Each graph is a namespace, and the store is pluggable through SelfGraph. The routing graph (32 companies, 84 filings, 220 statements) runs on a HydraDB node built from HydraDB's public source, with identical results to the Kuzu run (same top 10 pages on all 150 questions, 99.7% held-out routing). The per-filing page graphs run on embedded Kuzu.

**Tech stack**
Python, SelfGraph 0.3.0, HydraDB 0.5 (built from source) and Kuzu (embedded), PyMuPDF, rank-bm25, WordLlama. No API keys, no LLM calls, runs on a laptop CPU.

**Honest limits**
- Retrieval metrics plus a figure check; answer accuracy with an LLM is scripted (`evaluation/answer_eval.py`, free local model via Ollama) but not yet run.
- The dense baseline in the table uses a small offline embedder; the bge-small baseline script is included.
- Page graphs are on Kuzu: bulk-loading all 12,013 pages into one HydraDB 0.5 node stalled on full-scan lookups, so only the routing graph runs on HydraDB.

**Links**
- Repo: https://github.com/Swastikkkkk/selfgraph-finance
- Demo video: (add link)

**Team**
Swastik Dutt: everything.
