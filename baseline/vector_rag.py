"""Plain vector RAG baseline on FinanceBench (open 150).

Retrieves top-k chunks by cosine similarity over ONE shared index of all 84 filings,
which is the realistic setting: the system is not told which filing to look in.

Metrics per question:
  doc_hit@k   the right filing appears in the top k chunks
  page_hit@k  a gold evidence page appears in the top k chunks
  mrr         reciprocal rank of the first chunk on a gold page

Usage: python baseline/vector_rag.py --data data --embedder st:BAAI/bge-small-en-v1.5
"""
import argparse, json, time
from collections import defaultdict
from pathlib import Path

import numpy as np

from embedders import get_embedder


def load(p):
    return [json.loads(l) for l in open(p)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default="data")
    ap.add_argument("--embedder", default="st:BAAI/bge-small-en-v1.5")
    ap.add_argument("--ks", default="1,5,10,20")
    ap.add_argument("--out", default="results")
    a = ap.parse_args()

    data = Path(a.data)
    chunks, qs = load(data / "chunks.jsonl"), load(data / "questions.jsonl")
    ks = [int(k) for k in a.ks.split(",")]
    emb = get_embedder(a.embedder)
    tag = a.embedder.replace(":", "_").replace("/", "_")

    cache = data / f"emb_{tag}.npy"
    t0 = time.time()
    if cache.exists():
        C = np.load(cache)
    else:
        C = emb([c["text"] for c in chunks])
        np.save(cache, C)
    t_index = time.time() - t0

    Q = emb([q["question"] for q in qs], is_query=True) if getattr(emb, "supports_query", False) else emb([q["question"] for q in qs])
    S = Q @ C.T
    kmax = max(ks)
    top = np.argsort(-S, axis=1)[:, :kmax]

    per_q, agg = [], defaultdict(list)
    for qi, q in enumerate(qs):
        gold = {(d, p) for d, p in q["gold"]}
        hits = [(chunks[j]["doc"], chunks[j]["page"]) for j in top[qi]]
        first = next((r for r, h in enumerate(hits, 1) if h in gold), None)
        row = {"id": q["id"], "type": q["type"], "mrr": 1 / first if first else 0.0}
        for k in ks:
            row[f"doc_hit@{k}"] = float(any(d == q["doc"] for d, _ in hits[:k]))
            row[f"page_hit@{k}"] = float(any(h in gold for h in hits[:k]))
        row["top5"] = [chunks[j]["id"] for j in top[qi][:5]]
        per_q.append(row)
        for m, v in row.items():
            if isinstance(v, float):
                agg[m].append(v)
                agg[f"{q['type']}/{m}"].append(v)

    summary = {m: round(float(np.mean(v)), 4) for m, v in agg.items()}
    summary.update({"embedder": a.embedder, "n_questions": len(qs), "n_chunks": len(chunks),
                    "index_seconds": round(t_index, 1)})
    out = Path(a.out); out.mkdir(exist_ok=True)
    (out / f"vector_rag_{tag}.json").write_text(json.dumps({"summary": summary, "per_question": per_q}, indent=1))
    print(json.dumps({k: v for k, v in summary.items() if "/" not in k}, indent=1))


if __name__ == "__main__":
    main()
