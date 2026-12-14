#!/usr/bin/env bash
# Reproduce every retrieval number in README.md from scratch. Free, local, CPU only, no API keys.
# Then check them against benchmark/expected.json with: python benchmark/check.py
set -euo pipefail
cd "$(dirname "$0")/.."   # run from the repo root
[ -d financebench ] || git clone --depth 1 https://github.com/patronus-ai/financebench.git
python baseline/ingest.py --financebench financebench --out data

# Baselines, plus the same statement-page step with no graph (control)
python baseline/vector_rag.py --data data --embedder st:BAAI/bge-small-en-v1.5   # needs Hugging Face access
python baseline/vector_rag.py --data data --embedder wordllama                    # offline fallback
python baseline/vector_rag.py --data data --embedder wordllama --statements
python baseline/bm25_rag.py --data data
python baseline/bm25_rag.py --data data --statements
python baseline/bm25_rag.py --data data --ontology
python baseline/bm25_rag.py --data data --ontology --statements

# Graphs: catalog (companies, filings, statements, sections) and one graph per filing
for w in 0 1 2 3; do (cd selfgraph_rag && python build_graph.py --financebench ../financebench --data ../data --graphs ../graphs --worker $w --workers 4) & sleep 5; done; wait

# SelfGraph and ablations
(cd selfgraph_rag
 python evaluate.py --data ../data --graphs ../graphs --out ../results
 python evaluate.py --data ../data --graphs ../graphs --out ../results --no-sections
 python evaluate.py --data ../data --graphs ../graphs --out ../results --no-sections --no-statements
 python evaluate.py --data ../data --graphs ../graphs --out ../results --no-sections --no-statements --no-ontology
 python evaluate.py --data ../data --graphs ../graphs --out ../results --no-sections --no-statements --dense wordllama)

# Checks: held-out routing and figures in the top 5 pages
python evaluation/heldout_routing.py --financebench financebench --data data --graphs graphs --out results
python evaluation/answer_support.py --financebench financebench --data data --results results
python evaluation/company_split.py --data data --results results

# Optional: answer accuracy with a free local model (needs Ollama running)
# python evaluation/answer_eval.py --model qwen2.5:7b

# Optional: every graph on a HydraDB node built from source (see README, "On HydraDB"); about 31 minutes to load
# bash hydradb/build_from_source.sh && (bash hydradb/run_node.sh > hydradb/node.log 2>&1 &) && sleep 10
# export HYDRADB_URI=bolt://127.0.0.1:7687 HYDRADB_TOKEN_FILE=hydradb/.hydradb/auth-token
# (cd selfgraph_rag
#  for w in 0 1 2 3; do python build_graph.py --financebench ../financebench --data ../data --graphs ../graphs_hydradb --store hydradb --worker $w --workers 4 & sleep 5; done; wait
#  python evaluate.py --data ../data --graphs ../graphs_hydradb --out ../results --store hydradb)
# python evaluation/heldout_routing.py --financebench financebench --data data --graphs graphs_hydradb --out results/hydradb --store hydradb \
#   && mv results/hydradb/heldout_routing.json results/heldout_routing_hydradb.json
