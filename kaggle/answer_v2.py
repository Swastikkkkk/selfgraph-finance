"""SelfGraph Finance: answer accuracy, version 2. Runs on Kaggle (GPU T4 x2) or Google Colab (free T4).

Kaggle: paste this whole file into ONE cell, with Internet on and the selfgraph-finance-bundle dataset added as input.
Colab: open kaggle/answer_v2_colab.ipynb, or upload selfgraph-finance-bundle.zip to /content and paste this file into a cell.
On two GPUs it answers with Qwen2.5-14B (AWQ); on one T4 with Qwen2.5-7B (AWQ), which fits with room for long pages
(set SG_BIG=1 to try the 14B on one T4: it fits, but runs about 4x slower). Output: a table and answers_v2.json.

What changed from v1:
- Answer model Qwen2.5-14B-Instruct (AWQ 4-bit, fits two T4s) instead of the 7B.
- Whole pages go to the model (token budget 9,000 for the top 5 pages), not the first 2,500 characters of each.
- A finance prompt: quote the line items with their page, write the formula, compute step by step, keep units,
  end with "Final answer:".
- Grading by a different model family (Phi-3.5-mini) with a strict rubric, plus a numeric check that needs no model.
- vLLM is installed with uv (the v1 venv failed because Kaggle's python has no ensurepip), pinned versions.
- Only the setups that matter: gold pages (the ceiling), vector RAG with bge-small, SelfGraph, SelfGraph + reranker.
- Logs prompt tokens (cost) and seconds per answer (latency) for each setup.
"""
import glob, json, os, re, subprocess, sys, time, zipfile
from collections import defaultdict

KAGGLE = os.path.exists('/kaggle/input')
W = '/kaggle/working' if KAGGLE else '/content/work'
try:
    N_GPU = len([l for l in subprocess.run(['nvidia-smi', '-L'], capture_output=True, text=True).stdout.splitlines() if l.startswith('GPU')])
except FileNotFoundError:
    N_GPU = 0
SETUPS = ['gold pages', 'vector_bge_small', 'selfgraph', 'selfgraph+rerank_fused']
TWO = N_GPU >= 2
ANSWER_MODEL = 'Qwen/Qwen2.5-14B-Instruct-AWQ' if TWO or os.environ.get('SG_BIG') == '1' else 'Qwen/Qwen2.5-7B-Instruct-AWQ'
FALLBACK_MODEL = 'Qwen/Qwen2.5-7B-Instruct' if TWO else 'Qwen/Qwen2.5-3B-Instruct'  # transformers path, only if vLLM can't be set up
JUDGE_MODEL = 'microsoft/Phi-3.5-mini-instruct'
TOP_K, CTX_TOKENS = 5, 9000
DRY = os.environ.get('SG_DRY') == '1'  # local test of the plumbing with canned model output


def find_bundle():
    if not KAGGLE and os.path.exists(f'{W}/bundle/candidates.json'):
        return f'{W}/bundle'
    roots = ['/kaggle/input'] if KAGGLE else ['/content']
    hits = [h for r in roots for h in glob.glob(f'{r}/**/candidates.json', recursive=True) if '/vv/' not in h]
    if hits:
        return os.path.dirname(hits[0])
    zips = [z for r in roots for z in glob.glob(f'{r}/**/selfgraph-finance-bundle*.zip', recursive=True)]
    assert zips, ('Add the selfgraph-finance-bundle dataset as input (Add Input > Your Datasets).' if KAGGLE else
                  'Upload selfgraph-finance-bundle.zip to /content first (the Files panel, or the upload cell).')
    zipfile.ZipFile(zips[0]).extractall(f'{W}/bundle')
    return f'{W}/bundle'


B = find_bundle()
qs = [json.loads(l) for l in open(f'{B}/questions.jsonl')]
pages = {}
for l in open(f'{B}/pages.jsonl'):
    r = json.loads(l); pages[f"{r['doc']}#p{r['page']}"] = r['text']
TUNED = set(sorted({q['company'] for q in qs})[:16])
os.makedirs(W, exist_ok=True)

# ---------- 1. Ranked page lists (reused from the first notebook run if it is in this session) ----------
RETR = r'''
import json, sys, time
from collections import defaultdict
import numpy as np, torch
from sentence_transformers import SentenceTransformer, CrossEncoder
B, W = sys.argv[1], sys.argv[2]
qs = [json.loads(l) for l in open(f'{B}/questions.jsonl')]
pages = {}
for l in open(f'{B}/pages.jsonl'):
    r = json.loads(l); pages[f"{r['doc']}#p{r['page']}"] = r['text']
chunks = [json.loads(l) for l in open(f'{B}/chunks.jsonl')]
cands = json.load(open(f'{B}/candidates.json'))
R = {'selfgraph': {q['id']: cands[q['id']]['selfgraph'] for q in qs}}
t0 = time.time()
emb = SentenceTransformer('BAAI/bge-small-en-v1.5', device='cuda')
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
del emb; torch.cuda.empty_cache()
ce = CrossEncoder('BAAI/bge-reranker-v2-m3', device='cuda', max_length=512); ce.model.half()
def windows(t, size=1400, step=1000):
    t = ' '.join(t.split())
    return [t[i:i + size] for i in range(0, max(1, len(t) - 400), step)] or [t]
pairs, owners = [], []
for q in qs:
    for h in R['selfgraph'][q['id']][:30]:
        for w in windows(pages.get(h, '')):
            pairs.append((q['question'], w)); owners.append((q['id'], h))
best = defaultdict(lambda: -1e9)
for o, v in zip(owners, ce.predict(pairs, batch_size=64, show_progress_bar=True)):
    best[o] = max(best[o], float(v))
R['selfgraph+rerank_fused'] = {}
for q in qs:
    L = R['selfgraph'][q['id']][:30]
    f = defaultdict(float)
    for lst in (L, sorted(L, key=lambda h: -best[(q['id'], h)])):
        for r, h in enumerate(lst, 1):
            f[h] += 1 / (60 + r)
    R['selfgraph+rerank_fused'][q['id']] = sorted(L, key=lambda h: -f[h])
json.dump({'lists': {k: {i: v[:5] for i, v in d.items()} for k, d in R.items()}, 'bundle': B}, open(f'{W}/lists_v2.json', 'w'))
print(f'lists built in {time.time() - t0:.0f}s')
'''

lists = None
for path in (f'{W}/lists_v2.json', f'{W}/lists.json'):
    if os.path.exists(path):
        L = json.load(open(path))['lists']
        if all(s in L for s in SETUPS if s != 'gold pages'):
            lists = L; print('reusing ranked lists from', path); break
if lists is None:
    open(f'{W}/retr_v2.py', 'w').write(RETR)
    subprocess.run([sys.executable, f'{W}/retr_v2.py', B, W], check=True)
    lists = json.load(open(f'{W}/lists_v2.json'))['lists']
lists['gold pages'] = {q['id']: sorted({f'{d}#p{p}' for d, p in q['gold']}) for q in qs}

# ---------- 2. vLLM in its own environment, made with uv ----------
GEN = r'''
import json, os, sys, time
os.environ.setdefault('VLLM_WORKER_MULTIPROC_METHOD', 'spawn'); os.environ.setdefault('TOKENIZERS_PARALLELISM', 'false')

SYSTEM = ('You are a careful financial analyst answering questions about SEC filings. Use only the pages given. '
          'Work like this: 1) quote each figure you use with its line item, period, units and page; '
          '2) if a calculation is needed, write the formula, then compute it step by step; '
          '3) keep the units the question asks for (for example USD millions, %, ratio to two decimals) and round as asked; '
          '4) for yes/no or explanatory questions, state the conclusion and the one or two facts behind it. '
          'If the pages truly do not contain what is needed, say what is missing. '
          'End with one line that starts with "Final answer:".')
USER = '{ctx}\n\nQuestion: {q}'
JUDGE = ('You grade answers to questions about company financial filings.\n\nQuestion: {q}\n\nReference answer: {gold}\n\n'
         'Candidate answer: {cand}\n\nRules: CORRECT if the candidate gives the same figure as the reference (rounding within '
         'about 1% is fine, and so are equivalent units, e.g. $1,577 million = $1.577 billion), or, for a yes/no or explanatory '
         'question, reaches the same conclusion for the same main reason. INCORRECT if a key figure differs, the conclusion '
         'differs, the answer is vague, or it says it cannot answer. Reply with one word: CORRECT or INCORRECT.')

def main():
    engine, job, out = sys.argv[1:4]
    J = json.load(open(job)); model, mode, items = J['model'], J['mode'], J['items']
    if engine == 'dry':
        txt = 'Final answer: $1577.00' if mode == 'answer' else 'CORRECT'
        json.dump({'rows': [{'text': txt, 'prompt_tokens': 1000, 'secs': 0.1} for _ in items], 'secs': 0.0, 'model': model, 'engine': engine}, open(out, 'w'))
        return
    from transformers import AutoTokenizer
    tok = AutoTokenizer.from_pretrained(model)

    def answer_msgs(it):
        enc = [tok.encode(t, add_special_tokens=False) for _, t in it['pages']]
        cap = max([len(e) for e in enc] + [1])
        while sum(min(len(e), cap) for e in enc) > J['ctx_tokens']:
            cap = int(cap * 0.92)
        ctx = '\n\n'.join(f'=== Page {pid} ===\n' + tok.decode(e[:cap]) for (pid, _), e in zip(it['pages'], enc))
        return [{'role': 'system', 'content': SYSTEM}, {'role': 'user', 'content': USER.format(ctx=ctx, q=it['q'])}]

    msgs = [answer_msgs(it) if mode == 'answer' else [{'role': 'user', 'content': JUDGE.format(**it)}] for it in items]
    texts = [tok.apply_chat_template(m, tokenize=False, add_generation_prompt=True) for m in msgs]
    ntok = [len(tok.encode(t, add_special_tokens=False)) for t in texts]
    max_new = 1024 if mode == 'answer' else 4
    t0 = time.time()
    if engine == 'vllm':
        from vllm import LLM, SamplingParams
        llm = LLM(model, dtype='half', tensor_parallel_size=J['tp'], max_model_len=J['max_len'], gpu_memory_utilization=0.92,
                  quantization='awq' if 'AWQ' in model else None, disable_custom_all_reduce=True, seed=0,
                  enforce_eager=J['tp'] == 1)
        t0 = time.time()
        res = llm.generate(texts, SamplingParams(temperature=0, max_tokens=max_new))
        outs = [r.outputs[0].text.strip() for r in res]
    else:
        import torch
        from transformers import AutoModelForCausalLM
        tok.padding_side = 'left'
        if tok.pad_token is None:
            tok.pad_token = tok.eos_token
        m = AutoModelForCausalLM.from_pretrained(model, dtype=torch.float16, device_map='auto')
        t0 = time.time(); outs = []
        bs = 4 if mode == 'answer' else 16
        for i in range(0, len(texts), bs):
            e = tok(texts[i:i + bs], return_tensors='pt', padding=True, truncation=True, max_length=J['max_len'] - max_new, add_special_tokens=False).to(m.device)
            with torch.no_grad():
                g = m.generate(**e, max_new_tokens=max_new, do_sample=False)
            outs += [tok.decode(x[e['input_ids'].shape[1]:], skip_special_tokens=True).strip() for x in g]
            print(min(i + bs, len(texts)), '/', len(texts), flush=True)
    secs = time.time() - t0
    json.dump({'rows': [{'text': o, 'prompt_tokens': n, 'secs': secs / len(outs)} for o, n in zip(outs, ntok)],
               'secs': secs, 'model': model, 'engine': engine}, open(out, 'w'))

if __name__ == '__main__':
    main()
'''
open(f'{W}/gen_v2.py', 'w').write(GEN)
VPY = f'{W}/vv/bin/python'
engine = 'dry' if DRY else None
if not DRY:
    try:
        sh = lambda *a, **k: subprocess.run(list(a), check=True, **k)
        sh(sys.executable, '-m', 'pip', 'install', '-q', 'uv')
        if not os.path.exists(VPY):
            sh(sys.executable, '-m', 'uv', 'venv', f'{W}/vv', '--python', '3.11')
        sh(sys.executable, '-m', 'uv', 'pip', 'install', '-q', '--python', VPY, 'vllm==0.7.3', 'transformers==4.49.0', timeout=2400)
        engine = 'vllm'
    except Exception as e:
        print('vLLM setup failed, using transformers (slower, 7B model):', repr(e)[:300])
        engine = 'transformers'


def run(job, name):
    jf, of = f'{W}/{name}_job.json', f'{W}/{name}_out.json'
    json.dump(job, open(jf, 'w'))
    py = VPY if engine == 'vllm' else sys.executable
    if subprocess.run([py, f'{W}/gen_v2.py', engine, jf, of]).returncode != 0 and engine == 'vllm':
        print(f'{name}: vLLM run failed, retrying on transformers')
        if job['model'] == ANSWER_MODEL:
            job = {**job, 'model': FALLBACK_MODEL}; json.dump(job, open(jf, 'w'))
        subprocess.run([sys.executable, f'{W}/gen_v2.py', 'transformers', jf, of], check=True)
    return json.load(open(of))


# ---------- 3. Answer every setup with one model load, then grade with another model ----------
order = [(s, q) for s in SETUPS for q in qs]
t0 = time.time()
print(f'{N_GPU} GPU(s), answer model {ANSWER_MODEL}, engine {engine}')
A = run({'model': ANSWER_MODEL if engine != 'transformers' else FALLBACK_MODEL, 'mode': 'answer', 'tp': 2 if TWO else 1,
         'max_len': 12288 if TWO else 11264,
         'ctx_tokens': CTX_TOKENS,
         'items': [{'q': q['question'], 'pages': [[h, pages.get(h, '')] for h in lists[s][q['id']][:TOP_K]]} for s, q in order]}, 'answers_v2')
print(f"answered {len(order)} in {time.time() - t0:.0f}s with {A['model']} on {A['engine']}")


def final_of(t):
    m = re.findall(r'final answer\s*[:：]\s*(.+)', t, re.I)
    return (m[-1] if m else t.strip().split('\n')[-1]).strip()


Jg = run({'model': JUDGE_MODEL, 'mode': 'judge', 'tp': 1, 'max_len': 4096,
          'items': [{'q': q['question'], 'gold': q['answer'][:1500], 'cand': a['text'][-2500:]} for (s, q), a in zip(order, A['rows'])]}, 'judge_v2')

NUM = re.compile(r'-?\d[\d,]*\.?\d*')
def nums(t):
    out = []
    for x in NUM.findall(t):
        try: out.append(float(x.replace(',', '')))
        except ValueError: pass
    return out
def number_check(gold, final):  # short figure answers only: every figure in the gold answer is in the final answer, units and sign forgiven
    if len(gold) > 60:
        return None
    g = [x for x in nums(gold) if not (x.is_integer() and 1990 <= x <= 2035) and abs(x) >= 0.01]
    if not g:
        return None
    c = [abs(y) for y in nums(final)]
    sc = (1, 100, 0.01, 1e3, 1e-3, 1e6, 1e-6, 1e9, 1e-9)
    return all(any(abs(y * s - abs(x)) <= 0.01 * abs(x) + 0.005 for y in c for s in sc) for x in g)

res = {'answers': {}, 'answer_split': {}, 'notes': [
    f"answer model {A['model']} ({A['engine']}), top {TOP_K} pages, up to {CTX_TOKENS} context tokens, temperature 0",
    f'grader {JUDGE_MODEL} (different model family), strict rubric; number_check needs no model',
    'strict = grader says correct and, for short figure answers, the figures match']}
rows_by = defaultdict(list)
for (s, q), a, v in zip(order, A['rows'], Jg['rows']):
    fin = final_of(a['text'])
    nc = number_check(q['answer'], fin)
    ok = 'INCORRECT' not in v['text'].upper() and 'CORRECT' in v['text'].upper()
    rows_by[s].append({'id': q['id'], 'company': q['company'], 'type': q['type'], 'question': q['question'], 'gold': q['answer'],
                       'final': fin, 'answer': a['text'], 'judge': ok, 'number_check': nc, 'strict': ok and nc is not False,
                       'prompt_tokens': a['prompt_tokens'], 'pages': lists[s][q['id']][:TOP_K]})
mean = lambda xs: round(sum(xs) / len(xs), 4) if xs else None
for s in SETUPS:
    R = rows_by[s]; numeric = [r['number_check'] for r in R if r['number_check'] is not None]
    res['answers'][s] = {'accuracy': mean([r['judge'] for r in R]), 'strict': mean([r['strict'] for r in R]),
                         'number_check': mean(numeric), 'number_check_n': len(numeric),
                         'by_type': {t: mean([r['judge'] for r in R if r['type'] == t]) for t in sorted({r['type'] for r in R})},
                         'mean_prompt_tokens': round(sum(r['prompt_tokens'] for r in R) / len(R)),
                         'secs_per_answer': round(A['rows'][0]['secs'], 2), 'rows': R}
    res['answer_split'][s] = {h: mean([r['judge'] for r in R if (r['company'] in TUNED) == (h == 'tuned')]) for h in ('tuned', 'untouched')}
json.dump(res, open(f'{W}/answers_v2.json', 'w'), indent=1)

print(f"\n{'setup':24s} {'accuracy':>9s} {'strict':>7s} {'numbers':>8s} {'metrics':>8s} {'domain':>7s} {'novel':>6s} {'tuned':>6s} {'untouched':>9s} {'tokens':>7s}")
for s in SETUPS:
    a, sp = res['answers'][s], res['answer_split'][s]; bt = a['by_type']
    print(f"{s:24s} {a['accuracy']:9.3f} {a['strict']:7.3f} {a['number_check']:8.3f} {bt.get('metrics-generated', 0):8.3f} "
          f"{bt.get('domain-relevant', 0):7.3f} {bt.get('novel-generated', 0):6.3f} {sp['tuned']:6.3f} {sp['untouched']:9.3f} {a['mean_prompt_tokens']:7d}")
print(f"\nnumber check over {res['answers']['gold pages']['number_check_n']} questions whose gold answer is a short figure")
print(f'wrote {W}/answers_v2.json: send this file')
if not KAGGLE:
    try:
        from google.colab import files
        files.download(f'{W}/answers_v2.json')
    except Exception:
        pass
