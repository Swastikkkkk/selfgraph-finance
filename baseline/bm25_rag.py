"""Lexical control: BM25 over the same shared chunk index, with no graph.
Separates the gain from graph routing from the gain of keyword search itself.
Usage: python baseline/bm25_rag.py --data data [--ontology]
"""
import argparse, json, re, sys
from collections import defaultdict
from pathlib import Path

import numpy as np
from rank_bm25 import BM25Okapi

TOK = re.compile(r"[a-z0-9]+")


def tok(t):
    return TOK.findall(t.lower())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default="data")
    ap.add_argument("--ontology", action="store_true")
    ap.add_argument("--statements", action="store_true", help="control: hoist statement pages, no graph")
    ap.add_argument("--out", default="results")
    a = ap.parse_args()
    data = Path(a.data)
    chunks = [json.loads(l) for l in open(data / "chunks.jsonl")]
    qs = [json.loads(l) for l in open(data / "questions.jsonl")]
    expand = (lambda q: q)
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "selfgraph_rag"))
    if a.ontology:
        from ontology import expand
    if a.statements:
        from ontology import statements_for
        from statements import hoist, page_index
        sidx = page_index(json.loads(l) for l in open(data / "pages.jsonl"))
    bm = BM25Okapi([tok(c["text"]) for c in chunks])
    ks, per_q, agg = [1, 5, 10, 20], [], defaultdict(list)
    for q in qs:
        s = bm.get_scores(tok(expand(q["question"])))
        seen, ranked = set(), []
        for j in np.argsort(-s)[:200]:
            h = (chunks[j]["doc"], chunks[j]["page"])
            if h not in seen:
                seen.add(h); ranked.append(h)
        if a.statements:
            ranked = hoist(ranked, statements_for(q["question"]), sidx)
        gold = {(d, p) for d, p in q["gold"]}
        first = next((i for i, h in enumerate(ranked[:20], 1) if h in gold), None)
        row = {"id": q["id"], "type": q["type"], "mrr": 1 / first if first else 0.0, "top10": [f"{d}#p{p}" for d, p in ranked[:10]]}
        for k in ks:
            row[f"doc_hit@{k}"] = float(any(d == q["doc"] for d, _ in ranked[:k]))
            row[f"page_hit@{k}"] = float(any(h in gold for h in ranked[:k]))
        per_q.append(row)
        for m, v in row.items():
            if isinstance(v, float):
                agg[m].append(v); agg[f"{q['type']}/{m}"].append(v)
    summary = {m: round(float(np.mean(v)), 4) for m, v in agg.items()}
    summary["system"] = "bm25" + ("+ontology" if a.ontology else "") + ("+statements" if a.statements else "")
    Path(a.out).mkdir(exist_ok=True)
    (Path(a.out) / f"{summary['system'].replace('+', '_')}.json").write_text(json.dumps({"summary": summary, "per_question": per_q}, indent=1))
    print(json.dumps({k: v for k, v in summary.items() if "/" not in k}))


if __name__ == "__main__":
    main()
