"""Writes kaggle/selfgraph_kaggle.ipynb. Edit the cells here, then run: python kaggle/build_notebook.py"""
import json
from pathlib import Path

ANSWER_STAGE = (Path(__file__).resolve().parent / "answer_stage.py").read_text()

CELLS = [
("md", """# SelfGraph Finance on a free Kaggle GPU

Runs the parts of the evaluation that need models, on all 150 FinanceBench questions:

1. **bge-small vector RAG baseline** (`BAAI/bge-small-en-v1.5`) over the same shared chunk index.
2. **Cross-encoder reranker** (`BAAI/bge-reranker-v2-m3`) on each system's top 30 pages.
3. **End-to-end answer accuracy**: `Qwen2.5-7B-Instruct` answers from each system's top 5 pages and grades each answer against FinanceBench's gold answer.

Settings: **Accelerator GPU T4 x2**, **Internet on**, and the `selfgraph-finance-bundle` dataset added as input.
Output: a results table, and `/kaggle/working/selfgraph_kaggle_results.json`."""),

("code", """import glob, json, os, re, subprocess, sys, time, zipfile
from collections import defaultdict
import numpy as np, torch

def find_bundle():
    hits = glob.glob('/kaggle/input/**/candidates.json', recursive=True)
    if hits:
        return os.path.dirname(hits[0])
    zips = glob.glob('/kaggle/input/**/selfgraph-finance-bundle*.zip', recursive=True)
    assert zips, 'Add the selfgraph-finance-bundle dataset as input (Add Input > Your Datasets).'
    zipfile.ZipFile(zips[0]).extractall('/kaggle/working/bundle')
    return '/kaggle/working/bundle'

B = find_bundle()
qs = [json.loads(l) for l in open(f'{B}/questions.jsonl')]
pages = {}
for l in open(f'{B}/pages.jsonl'):
    r = json.loads(l); pages[f"{r['doc']}#p{r['page']}"] = r['text']
chunks = [json.loads(l) for l in open(f'{B}/chunks.jsonl')]
cands = json.load(open(f'{B}/candidates.json'))
gold = {q['id']: {f'{d}#p{p}' for d, p in q['gold']} for q in qs}
companies = sorted({q['company'] for q in qs}); TUNED = set(companies[:16])
print(len(qs), 'questions,', len(pages), 'pages,', len(chunks), 'chunks')
out = {'retrieval': {}, 'retrieval_split': {}, 'answers': {}, 'answer_split': {}, 'notes': []}

def metrics(ranked):  # ranked: {qid: [page ids]}
    m = defaultdict(list)
    for q in qs:
        L, g = ranked[q['id']], gold[q['id']]
        first = next((i for i, h in enumerate(L[:20], 1) if h in g), None)
        m['mrr'].append(1 / first if first else 0.0)
        for k in (1, 5, 10):
            m[f'page@{k}'].append(float(bool(g & set(L[:k]))))
            m[f'filing@{k}'].append(float(any(h.split('#p')[0] == q['doc'] for h in L[:k])))
    return {k: round(float(np.mean(v)), 4) for k, v in m.items()}

def split(ranked):
    res = {}
    for half, keep in (('tuned', lambda q: q['company'] in TUNED), ('untouched', lambda q: q['company'] not in TUNED)):
        S = [q for q in qs if keep(q)]
        res[half] = {f'page@{k}': round(float(np.mean([bool(gold[q['id']] & set(ranked[q['id']][:k])) for q in S])), 4) for k in (1, 10)}
    return res

R = {name: {q['id']: cands[q['id']][name] for q in qs} for name in ('selfgraph', 'vector_wordllama', 'bm25')}"""),

("md", "## 1. bge-small vector RAG baseline"),

("code", """from sentence_transformers import SentenceTransformer
emb = SentenceTransformer('BAAI/bge-small-en-v1.5', device='cuda')
t0 = time.time()
C = emb.encode([c['text'] for c in chunks], batch_size=256, normalize_embeddings=True, show_progress_bar=True, convert_to_numpy=True)
Q = emb.encode(['Represent this sentence for searching relevant passages: ' + q['question'] for q in qs], normalize_embeddings=True, convert_to_numpy=True)
order = np.argsort(-(Q @ C.T), axis=1)[:, :600]
R['vector_bge_small'] = {}
for i, q in enumerate(qs):
    seen = []
    for j in order[i]:
        h = f"{chunks[j]['doc']}#p{chunks[j]['page']}"
        if h not in seen:
            seen.append(h)
        if len(seen) == 30:
            break
    R['vector_bge_small'][q['id']] = seen
print(f'indexed in {time.time() - t0:.0f}s')
del emb; torch.cuda.empty_cache()"""),

("md", """## 2. Cross-encoder reranker

Each page is cut into windows and scored by its best window. `+ rerank` orders the system's own top 30 by the reranker.
`+ rerank (fused)` combines the system's order and the reranker's order by reciprocal rank fusion, so statement pages the graph found keep some weight.
The fused version was chosen as the main SelfGraph row before this notebook was run."""),

("code", """from sentence_transformers import CrossEncoder
ce = CrossEncoder('BAAI/bge-reranker-v2-m3', device='cuda', max_length=512)
ce.model.half()

def windows(text, size=1400, step=1000):
    text = ' '.join(text.split())
    return [text[i:i + size] for i in range(0, max(1, len(text) - 400), step)] or [text]

page_score_cache = {}
def rerank(name, pool=30):
    pairs, owners = [], []
    for q in qs:
        for h in R[name][q['id']][:pool]:
            if (q['id'], h) in page_score_cache:
                continue
            for w in windows(pages.get(h, '')):
                pairs.append((q['question'], w)); owners.append((q['id'], h))
    if pairs:
        s = ce.predict(pairs, batch_size=64, show_progress_bar=True)
        best = defaultdict(lambda: -1e9)
        for o, v in zip(owners, s):
            best[o] = max(best[o], float(v))
        page_score_cache.update(best)
    pure, fused = {}, {}
    for q in qs:
        L = R[name][q['id']][:pool]
        by_ce = sorted(L, key=lambda h: -page_score_cache[(q['id'], h)])
        pure[q['id']] = by_ce
        f = defaultdict(float)
        for lst in (L, by_ce):
            for r, h in enumerate(lst, 1):
                f[h] += 1 / (60 + r)
        fused[q['id']] = sorted(L, key=lambda h: -f[h])
    return pure, fused

t0 = time.time()
for name in ('selfgraph', 'vector_bge_small', 'bm25'):
    R[f'{name}+rerank'], R[f'{name}+rerank_fused'] = rerank(name)
print(f'reranked in {time.time() - t0:.0f}s')
for name, ranked in R.items():
    out['retrieval'][name] = metrics(ranked); out['retrieval_split'][name] = split(ranked)
import pandas as pd
print(pd.DataFrame(out['retrieval']).T[['filing@1', 'page@1', 'page@5', 'page@10', 'mrr']].sort_values('page@10').to_string())
print(pd.DataFrame({k: {f'{h}/{m}': v[h][m] for h in v for m in v[h]} for k, v in out['retrieval_split'].items()}).T.to_string())
"""),

("md", """## 3. End-to-end answer accuracy

Each system answers from its own top 5 pages. The same model then grades each answer against FinanceBench's gold answer (CORRECT or INCORRECT).
`gold pages` answers from the gold evidence pages themselves: the ceiling for this model."""),

("code", "ANSWER_STAGE = " + repr(ANSWER_STAGE)),

("code", """# The answer stage runs in its own process: vLLM goes into a separate venv so it can't clash with
# Kaggle's preinstalled torch. If vLLM can't be set up, the same script runs on transformers (slower).
SYSTEMS = ['gold pages', 'vector_wordllama', 'vector_bge_small', 'bm25', 'selfgraph', 'selfgraph+rerank_fused']
lists = {name: {q['id']: (sorted(gold[q['id']]) if name == 'gold pages' else R[name][q['id']])[:5] for q in qs} for name in SYSTEMS}
json.dump({'lists': lists, 'bundle': B, 'tuned': sorted(TUNED)}, open('/kaggle/working/lists.json', 'w'))
open('/kaggle/working/answer_stage.py', 'w').write(ANSWER_STAGE)
del ce; torch.cuda.empty_cache()
import gc; gc.collect(); torch.cuda.empty_cache()
ok = False
try:
    subprocess.run([sys.executable, '-m', 'venv', '/kaggle/working/vv'], check=True)
    subprocess.run(['/kaggle/working/vv/bin/pip', 'install', '-q', 'vllm==0.6.6.post1'], check=True, timeout=1800)
    ok = subprocess.run(['/kaggle/working/vv/bin/python', '/kaggle/working/answer_stage.py', 'vllm']).returncode == 0
except Exception as e:
    print('vLLM setup failed:', repr(e)[:300])
if not ok:
    print('running the answer stage on transformers instead')
    subprocess.run([sys.executable, '/kaggle/working/answer_stage.py', 'transformers'], check=True)
out.update(json.load(open('/kaggle/working/answers.json')))"""),

("code", """out['notes'] += ['reranker BAAI/bge-reranker-v2-m3 on each system\\'s top 30 pages', 'vector baseline BAAI/bge-small-en-v1.5']
print(pd.DataFrame({k: {'accuracy': v['accuracy'], 'number match': v['number_match'], **v['by_type']} for k, v in out['answers'].items()}).T.to_string())
print(pd.DataFrame(out['answer_split']).T.to_string())
json.dump(out, open('/kaggle/working/selfgraph_kaggle_results.json', 'w'), indent=1)
print('wrote /kaggle/working/selfgraph_kaggle_results.json')"""),
]


def main():
    nb = {"cells": [], "metadata": {"kernelspec": {"display_name": "Python 3", "language": "python", "name": "python3"},
                                    "language_info": {"name": "python"},
                                    "kaggle": {"accelerator": "nvidiaTeslaT4", "isInternetEnabled": True, "isGpuEnabled": True}},
          "nbformat": 4, "nbformat_minor": 4}
    for kind, src in CELLS:
        cell = {"cell_type": "markdown" if kind == "md" else "code", "metadata": {}, "source": src.splitlines(keepends=True)}
        if kind == "code":
            cell.update({"execution_count": None, "outputs": []})
        nb["cells"].append(cell)
    p = Path(__file__).resolve().parent / "selfgraph_kaggle.ipynb"
    p.write_text(json.dumps(nb, indent=1))
    print(p)


if __name__ == "__main__":
    main()
