# Prove It: SelfGraph for finance filings

Deadline: Tue 15 Dec, 9:00 AM IST (from the Luma registration mail). Judging criteria and submission format still unconfirmed.

## Pick: finance (SEC 10-K / 10-Q / 8-K filings)
- FinanceBench (public, Patronus AI) has 150 open questions with gold evidence pages, so retrieval can be scored with no paid LLM.
- Every question names a company and a fiscal year. Plain vector RAG over 84 filings keeps pulling the wrong filing (wrong company or wrong year). Anchoring on Company -> Filing -> Year entities is exactly what a graph is good at.
- SelfGraph's versioned facts (as_of, supersede) map to restatements and year-over-year figures.
- HydraDB already reports FinanceBench numbers, so judges know the benchmark.

## SelfGraph approach
1. Structure first, free: `insert.facts` for Company, Filing (type, fiscal year, period end as event_time) from FinanceBench's document metadata.
2. Every page goes in with `insert.text(source_id="DOC#pN")`, so retrieval returns cited passages.
3. Ontology synonyms for finance terms (capex = purchases of PP&E, revenue = net sales, etc.) so keyword seeds hit statement line items.
4. Retrieval: seed on company + year, walk to the filing, rank its passages. LLM-free tiers by default; optional free LLM extraction (Groq or Gemini free tier) on statement pages only.
5. `check_answerable` to abstain when the graph lacks the filing.

## Benchmark
FinanceBench open 150, one shared index over all 84 filings (system is not told which filing).
Metrics: doc_hit@k, page_hit@k, MRR. Stretch: end-to-end answer accuracy with a free LLM judge.
Baseline to beat: plain vector RAG with BAAI/bge-small-en-v1.5 (and bge-base if time).

## Timeline (IST)
- Sun night: baseline harness (done), bge-small baseline numbers.
- Mon morning: build the SelfGraph graph over all 84 filings (LLM-free pilot: ~0.2 s/page, ~40 min for 12k pages), first eval.
- Mon afternoon: filing anchoring + finance ontology, ablations per question type.
- Mon night: results table, README, short demo.
- Tue 7 AM: submit, 2 h buffer.

## Status (Sun 13 Dec night)
Done: all 84 filings in SelfGraph, statement graph (HAS_STATEMENT), evaluation, ablations and no-graph controls, held-out routing check, figure-support check, README, `--store hydradb` option, license, SUBMISSION.md, demo video (`demo/make_video.py`).
Done (Dec 13 late): routing graph on a HydraDB node built from source, same numbers as Kuzu.
Done (Dec 14): every graph on HydraDB (indexed lookups plus one tenant scope per graph, 31 min load, same top 10 as Kuzu); section graph (HAS_SECTION) and primary statement pages, page@1 0.467 → 0.573, page@10 0.733 → 0.780; company split check.
Open: the bge-small baseline row (needs Hugging Face access), answer accuracy with Ollama (`evaluation/answer_eval.py`), uploading the video, submitting.
