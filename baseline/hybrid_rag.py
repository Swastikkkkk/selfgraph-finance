"""Strongest no-graph control: hybrid retrieval, BM25 (with the same finance synonyms SelfGraph uses)
fused with vector search by reciprocal rank fusion, over one shared index of all 84 filings.
This is the usual production RAG setup, so the graph has to beat it, not just plain vector search.
Usage: python baseline/hybrid_rag.py --data data --embedder wordllama
"""
import argparse, json, re, sys
from collections import defaultdict
from pathlib import Path

import numpy as np
from rank_bm25 import BM25Okapi

from embedders import get_embedder

TOK = re.compile(r"[a-z0-9]+")


def tok(t):
    return TOK.findall(t.lower())


def pages_from(order, chunks, n=300):
    seen, out = set(), []
    for j in order[:n * 3]:
        h = (chunks[j]["doc"], chunks[j]["page"])
        if h not in seen:
            seen.add(h); out.append(h)
        if len(out) >= n:
            break
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default="data")
    ap.add_argument("--embedder", default="wordllama")
    ap.add_argument("--rrf-k", type=int, default=60)
    ap.add_argument("--out", default="results")
    a = ap.parse_args()
    data = Path(a.data)
    chunks = [json.loads(l) for l in open(data / "chunks.jsonl")]
    qs = [json.loads(l) for l in open(data / "questions.jsonl")]
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "selfgraph_rag"))
    from ontology import expand

    emb = get_embedder(a.embedder)
    tag = a.embedder.replace(":", "_").replace("/", "_")
    cache = data / f"emb_{tag}.npy"
    C = np.load(cache) if cache.exists() else emb([c["text"] for c in chunks])
    Q = emb([q["question"] for q in qs])
    vec_order = np.argsort(-(Q @ C.T), axis=1)
    bm = BM25Okapi([tok(c["text"]) for c in chunks])

    ks, per_q, agg = [1, 5, 10, 20], [], defaultdict(list)
    for qi, q in enumerate(qs):
        lex = pages_from(np.argsort(-bm.get_scores(tok(expand(q["question"])))), chunks)
        vec = pages_from(vec_order[qi], chunks)
        score = defaultdict(float)
        for lst in (lex, vec):
            for r, h in enumerate(lst, 1):
                score[h] += 1 / (a.rrf_k + r)
        ranked = sorted(score, key=lambda h: -score[h])
        gold = {(d, p) for d, p in q["gold"]}
        first = next((i for i, h in enumerate(ranked[:20], 1) if h in gold), None)
        row = {"id": q["id"], "type": q["type"], "mrr": 1 / first if first else 0.0,
               "top10": [f"{d}#p{p}" for d, p in ranked[:10]]}
        for k in ks:
            row[f"doc_hit@{k}"] = float(any(d == q["doc"] for d, _ in ranked[:k]))
            row[f"page_hit@{k}"] = float(any(h in gold for h in ranked[:k]))
        per_q.append(row)
        for m, v in row.items():
            if isinstance(v, float):
                agg[m].append(v); agg[f"{q['type']}/{m}"].append(v)
    summary = {m: round(float(np.mean(v)), 4) for m, v in agg.items()}
    summary["system"] = f"hybrid_bm25_ontology_{tag}"
    Path(a.out).mkdir(exist_ok=True)
    (Path(a.out) / f"{summary['system']}.json").write_text(json.dumps({"summary": summary, "per_question": per_q}, indent=1))
    print(json.dumps({k: v for k, v in summary.items() if "/" not in k}))


if __name__ == "__main__":
    main()
