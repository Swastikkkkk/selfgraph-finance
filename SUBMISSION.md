# Submission text (draft)

Ready-to-paste answers for the Prove It form. The fields follow HydraDB's earlier hackathon form; check them against the official form before pasting.

**Project name**
SelfGraph Finance

**One-line description**
SelfGraph routes each FinanceBench question through a company → filing graph before searching pages, and finds the right evidence page 6x more often than vector RAG.

**Industry and benchmark**
Finance. FinanceBench open set (Patronus AI): 150 analyst questions over 84 SEC filings and earnings releases from 32 companies, with gold evidence pages.

**Problem**
Financial questions are tied to one company and one period ("3M's FY2018 capex", "J&J's Q2 2023 margin"). A flat vector index over thousands of filing pages has no idea which filing a question is about, so it returns the right line item from the wrong year or the wrong company. On FinanceBench, vector RAG puts the right filing first for only 21% of questions.

**What we built**
- A catalog graph in SelfGraph: Company entities with ticker aliases, Filing entities with fiscal year, quarter, form and date, linked by FILED relations.
- One SelfGraph graph per filing, with every page inserted as cited text, built LLM-free.
- A router that finds the company named in the question, walks FILED to its filings, and ranks them by the period asked about, then searches only that filing's passages with finance synonyms ("capex" → "purchases of property, plant and equipment").
- Baselines on the same corpus and the same metrics: vector RAG, BM25, BM25 with the same synonyms, plus ablations.

**Results (retrieval, 150 questions, one shared index of 12,013 pages)**

| System | right filing @1 | evidence page @10 |
|---|---|---|
| Vector RAG | 0.21 | 0.10 |
| BM25 | 0.27 | 0.14 |
| SelfGraph routing + synonyms | **0.89** | **0.61** |

page@10 on metrics questions: 0.00 (vector) vs 0.74 (SelfGraph).

**How it uses SelfGraph and HydraDB**
Entities, aliases, properties and versioned relations in SelfGraph hold the company and filing structure; `neighbors` walks Company → Filing; passage search with `source_id` per page gives cited evidence. Each graph is a namespace, and the store is pluggable: embedded Kuzu by default, or `--store hydradb` to run every graph on one HydraDB node through `HydraDBStore`.

**Tech stack**
Python, SelfGraph 0.3.0, Kuzu (embedded) or HydraDB, PyMuPDF, rank-bm25, WordLlama. No API keys, no LLM calls, runs on a laptop CPU.

**Honest limits**
- Retrieval metrics only; answer accuracy with an LLM is not measured yet.
- The dense baseline in the table uses a small offline embedder; the bge-small baseline script is included.
- The HydraDB store path is wired but the published numbers come from Kuzu.

**Links**
- Repo: https://github.com/Swastikkkkk/selfgraph-finance
- Demo video: (add link)

**Team**
Swastik Dutt: everything.
