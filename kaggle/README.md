# Model-based checks on a free Kaggle GPU

The build machine had no model downloads, so the checks that need models run in one Kaggle notebook:
the bge-small vector baseline, a cross-encoder reranker (bge-reranker-v2-m3) and end-to-end answer accuracy
(Qwen2.5-7B-Instruct answers from each system's top 5 pages and grades them against FinanceBench's gold answers).

1. `python kaggle/dump_graph_rankings.py` (after `build_graph.py`), then `python kaggle/make_bundle.py --dump kaggle/graph_rankings.json`.
2. On Kaggle, create a private dataset from `kaggle/selfgraph-finance-bundle.zip`.
3. Import `kaggle/selfgraph_kaggle.ipynb`, add the dataset as input, set GPU T4 x2 and Internet on, and run all.
4. The notebook prints the tables and writes `selfgraph_kaggle_results.json`; put it in `results/`.

`python kaggle/build_notebook.py` regenerates the notebook from its cell sources and `answer_stage.py`.
