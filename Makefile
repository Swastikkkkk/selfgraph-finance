# Benchmark harness (see benchmark/README.md). `make eval` reruns every retrieval number in README.md (free, CPU, no API keys).
PY ?= python3

.PHONY: eval retrieval check answers hydradb

eval:            ## everything: ingest, baselines, graphs, SelfGraph, ablations, checks
	bash benchmark/run_all.sh
	$(PY) benchmark/check.py

retrieval:       ## SelfGraph and the checks on graphs already built (minutes, not hours)
	cd selfgraph_rag && $(PY) evaluate.py --data ../data --graphs ../graphs --out ../results
	$(PY) evaluation/answer_support.py --financebench financebench --data data --results results
	$(PY) evaluation/company_split.py --data data --results results
	$(PY) benchmark/check.py

check:           ## compare results/ with the numbers in README.md
	$(PY) benchmark/check.py

answers:         ## answer accuracy, same free LLM for every system (needs one GPU: Colab T4 or Kaggle)
	$(PY) kaggle/answer_v2.py

hydradb:         ## the same graphs on a HydraDB node built from source
	bash hydradb/build_from_source.sh

# copy the graph builder into the live-ticker function (web/api/live.py)
sync-live:
	cp selfgraph_rag/product.py selfgraph_rag/figures.py selfgraph_rag/statements.py selfgraph_rag/sections.py web/api/_sg/
