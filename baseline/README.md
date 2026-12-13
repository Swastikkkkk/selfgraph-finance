# Vector RAG baseline (FinanceBench open 150)

```bash
python -m venv .venv && . .venv/bin/activate
pip install pymupdf numpy sentence-transformers
git clone --depth 1 https://github.com/patronus-ai/financebench.git
python baseline/ingest.py --financebench financebench --out data
python baseline/vector_rag.py --data data --embedder st:BAAI/bge-small-en-v1.5
```

`--embedder wordllama` is a tiny offline fallback, not a fair baseline.

| Embedder | doc_hit@10 | page_hit@10 | page_hit@20 | MRR |
|---|---|---|---|---|
| wordllama (offline fallback) | 0.453 | 0.100 | 0.140 | 0.058 |
| bge-small-en-v1.5 | todo | todo | todo | todo |
