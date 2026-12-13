#!/usr/bin/env bash
# Reproduce every number in README.md. Free, local, no API keys.
set -euo pipefail
[ -d financebench ] || git clone --depth 1 https://github.com/patronus-ai/financebench.git
python baseline/ingest.py --financebench financebench --out data
python baseline/vector_rag.py --data data --embedder st:BAAI/bge-small-en-v1.5   # needs Hugging Face access
python baseline/vector_rag.py --data data --embedder wordllama                    # offline fallback
python baseline/bm25_rag.py --data data
python baseline/bm25_rag.py --data data --ontology
for w in 0 1 2 3; do (cd selfgraph_rag && python build_graph.py --financebench ../financebench --data ../data --graphs ../graphs --worker $w --workers 4) & sleep 5; done; wait
cd selfgraph_rag
python evaluate.py --data ../data --graphs ../graphs --out ../results --no-ontology
python evaluate.py --data ../data --graphs ../graphs --out ../results
python evaluate.py --data ../data --graphs ../graphs --out ../results --dense st:BAAI/bge-small-en-v1.5
