"""Answer stage of the Kaggle notebook: answers each system's top 5 pages with Qwen2.5-7B-Instruct and grades them.
Run by the notebook as: python answer_stage.py vllm|transformers"""
import json, re, sys, time
import numpy as np
ENGINE = sys.argv[1]
MODEL = 'Qwen/Qwen2.5-7B-Instruct'
L = json.load(open('/kaggle/working/lists.json'))
B, TUNED = L['bundle'], set(L['tuned'])
qs = [json.loads(l) for l in open(f'{B}/questions.jsonl')]
pages = {}
for l in open(f'{B}/pages.jsonl'):
    r = json.loads(l); pages[f"{r['doc']}#p{r['page']}"] = r['text']
if ENGINE == 'vllm':
    from vllm import LLM, SamplingParams
    llm = LLM(MODEL, dtype='half', tensor_parallel_size=2, max_model_len=8192, gpu_memory_utilization=0.88, enforce_eager=True)
    tok = llm.get_tokenizer()
else:
    import torch
    from transformers import AutoModelForCausalLM, AutoTokenizer
    tok = AutoTokenizer.from_pretrained(MODEL); tok.padding_side = 'left'
    model = AutoModelForCausalLM.from_pretrained(MODEL, torch_dtype=torch.float16, device_map='auto')

def chat(prompts, max_new=384):
    texts = [tok.apply_chat_template([{'role': 'user', 'content': p}], tokenize=False, add_generation_prompt=True) for p in prompts]
    if ENGINE == 'vllm':
        res = llm.generate(texts, SamplingParams(temperature=0, max_tokens=max_new))
        return [r.outputs[0].text.strip() for r in res]
    outs = []
    for i in range(0, len(texts), 6):
        enc = tok(texts[i:i + 6], return_tensors='pt', padding=True, truncation=True, max_length=7600).to(model.device)
        with torch.no_grad():
            g = model.generate(**enc, max_new_tokens=max_new, do_sample=False)
        outs += [tok.decode(x[enc['input_ids'].shape[1]:], skip_special_tokens=True).strip() for x in g]
        print(min(i + 6, len(texts)), '/', len(texts), flush=True)
    return outs

ANSWER = ('You are a financial analyst. Answer the question using only the filing pages below. '
          'Show the key figures you used, then give a short final answer.\n\n{ctx}\n\nQuestion: {q}\nAnswer:')
JUDGE = ('Gold answer: {gold}\nCandidate answer: {cand}\n\nQuestion: {q}\n'
         'Is the candidate answer consistent with the gold answer (small rounding differences are fine)? '
         'Reply with exactly one word: CORRECT or INCORRECT.')
NUM = re.compile(r'-?\d[\d,]*\.?\d*')
def nums(t):
    out = []
    for x in NUM.findall(t):
        try: out.append(float(x.replace(',', '')))
        except ValueError: pass
    return out
def number_match(g_ans, cand):  # every number in the gold answer appears in the candidate, within 1%
    g = [x for x in nums(g_ans) if abs(x) >= 1]
    c = nums(cand)
    return bool(g) and all(any(abs(y - x) <= 0.01 * abs(x) + 1e-9 for y in c) for x in g)

res = {'answers': {}, 'answer_split': {}, 'notes': [f'answer model {MODEL}, engine {ENGINE}, judge = same model']}
t0 = time.time()
for name, lists in L['lists'].items():
    ctx = lambda ids: '\n\n'.join(f'[{h}]\n{pages.get(h, "")[:2500]}' for h in ids)
    answers = chat([ANSWER.format(ctx=ctx(lists[q['id']]), q=q['question']) for q in qs])
    verdicts = chat([JUDGE.format(gold=q['answer'], cand=a, q=q['question']) for q, a in zip(qs, answers)], max_new=4)
    rows = [{'id': q['id'], 'company': q['company'], 'type': q['type'], 'answer': a, 'gold': q['answer'],
             'correct': bool(re.match(r'\W*correct', v, re.I)), 'number_match': number_match(q['answer'], a)}
            for q, a, v in zip(qs, answers, verdicts)]
    res['answers'][name] = {'accuracy': round(float(np.mean([r['correct'] for r in rows])), 4),
                            'number_match': round(float(np.mean([r['number_match'] for r in rows])), 4),
                            'by_type': {t: round(float(np.mean([r['correct'] for r in rows if r['type'] == t])), 4) for t in sorted({q['type'] for q in qs})},
                            'rows': rows}
    res['answer_split'][name] = {h: round(float(np.mean([r['correct'] for r in rows if (r['company'] in TUNED) == (h == 'tuned')])), 4) for h in ('tuned', 'untouched')}
    print(f"{name:26s} accuracy {res['answers'][name]['accuracy']:.3f}  number match {res['answers'][name]['number_match']:.3f}  ({time.time() - t0:.0f}s)", flush=True)
json.dump(res, open('/kaggle/working/answers.json', 'w'))
