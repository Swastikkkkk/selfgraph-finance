# Model-based checks on a free Kaggle GPU

The build machine had no model downloads, so the checks that need models run in one Kaggle notebook:
the bge-small vector baseline, a cross-encoder reranker (bge-reranker-v2-m3) and end-to-end answer accuracy
(Qwen2.5-7B-Instruct answers from each system's top 5 pages and grades them against FinanceBench's gold answers).

1. `python kaggle/dump_graph_rankings.py` (after `build_graph.py`), then `python kaggle/make_bundle.py --dump kaggle/graph_rankings.json`.
2. On Kaggle, create a private dataset from `kaggle/selfgraph-finance-bundle.zip`.
3. Import `kaggle/selfgraph_kaggle.ipynb`, add the dataset as input, set GPU T4 x2 and Internet on, and run all.
4. The notebook prints the tables and writes `selfgraph_kaggle_results.json`; put it in `results/`.

`python kaggle/build_notebook.py` regenerates the notebook from its cell sources and `answer_stage.py`.

## Answer accuracy, version 2

`answer_v2.py` runs on Google Colab's free T4 (`answer_v2_colab.ipynb`: upload the bundle zip, Run all) or as one cell on Kaggle (GPU T4 x2). It answers with Qwen2.5-7B-Instruct (AWQ) on one T4, or the 14B on two, from whole pages, uses a step-by-step finance prompt, grades with a different model (Phi-3.5-mini) plus a model-free number check, and logs prompt tokens and seconds per answer. It runs only gold pages, bge-small, SelfGraph and SelfGraph + reranker, and writes `answers_v2.json`.
