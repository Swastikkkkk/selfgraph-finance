"""End-to-end answer accuracy with a free local model (Ollama). Not run in the published results: the build
machine had no model access. Run it on any laptop with Ollama:

  ollama pull qwen2.5:7b
  python evaluation/answer_eval.py --financebench financebench --data data --results results \
      --systems vector_rag_wordllama,bm25,selfgraph_ontology_statements --model qwen2.5:7b

Each system answers from its own top-k retrieved pages. The same model then grades each answer against
FinanceBench's gold answer (CORRECT / INCORRECT), the usual LLM-judge setup for this benchmark.
"""
import argparse, json, re, urllib.request
from pathlib import Path

ANSWER = ("You are a financial analyst. Answer the question using only the filing pages below. "
          "Show the key figures you used, then give a short final answer.\n\n{ctx}\n\nQuestion: {q}\nAnswer:")
JUDGE = ("Gold answer: {gold}\nCandidate answer: {cand}\n\nQuestion: {q}\n"
         "Is the candidate answer consistent with the gold answer (small rounding differences are fine)? "
         "Reply with exactly one word: CORRECT or INCORRECT.")


def ollama(model, prompt, host):
    req = urllib.request.Request(f"{host}/api/generate", data=json.dumps(
        {"model": model, "prompt": prompt, "stream": False, "options": {"temperature": 0, "num_ctx": 16384}}).encode(),
        headers={"Content-Type": "application/json"})
    return json.loads(urllib.request.urlopen(req, timeout=600).read())["response"].strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--financebench", default="financebench")
    ap.add_argument("--data", default="data")
    ap.add_argument("--results", default="results")
    ap.add_argument("--systems", default="vector_rag_wordllama,bm25,selfgraph_ontology_statements")
    ap.add_argument("--model", default="qwen2.5:7b")
    ap.add_argument("--host", default="http://localhost:11434")
    ap.add_argument("--k", type=int, default=5)
    ap.add_argument("--chars", type=int, default=3000, help="characters kept per page")
    ap.add_argument("--limit", type=int, default=0)
    a = ap.parse_args()
    fb = {json.loads(l)["financebench_id"]: json.loads(l) for l in open(Path(a.financebench) / "data/financebench_open_source.jsonl")}
    pages = {}
    for l in open(Path(a.data) / "pages.jsonl"):
        r = json.loads(l)
        pages[f"{r['doc']}#p{r['page']}"] = r["text"]
    summary = {}
    for sysname in a.systems.split(","):
        rows = json.loads((Path(a.results) / f"{sysname}.json").read_text())["per_question"]
        rows = rows[:a.limit] if a.limit else rows
        out, ok = [], 0
        for i, row in enumerate(rows, 1):
            q = fb[row["id"]]
            ctx = "\n\n".join(f"[{p}]\n{pages[p][:a.chars]}" for p in row["top10"][:a.k])
            cand = ollama(a.model, ANSWER.format(ctx=ctx, q=q["question"]), a.host)
            verdict = ollama(a.model, JUDGE.format(gold=q["answer"], cand=cand, q=q["question"]), a.host)
            good = bool(re.match(r"\W*correct", verdict, re.I))
            ok += good
            out.append({"id": row["id"], "answer": cand, "gold": q["answer"], "correct": good})
            print(f"{sysname} {i}/{len(rows)} acc={ok / i:.3f}", flush=True)
        summary[sysname] = round(ok / len(rows), 4)
        (Path(a.results) / f"answers_{sysname}_{a.model.replace(':', '_')}.json").write_text(json.dumps(out, indent=1))
    print(json.dumps(summary, indent=1))


if __name__ == "__main__":
    main()
