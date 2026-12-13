"""Builds kaggle/selfgraph-finance-bundle.zip, the Kaggle dataset the notebook reads.
It holds the FinanceBench questions with gold answers, the page texts, the shared chunk index,
and each system's top-30 candidate pages as computed in this repo (SelfGraph from its graph run,
BM25 and WordLlama vector RAG from the baselines). Usage: python kaggle/make_bundle.py --dump graph_rankings.json
graph_rankings.json comes from kaggle/dump_graph_rankings.py (needs the built graphs)."""
import argparse, json, re, sys, zipfile
from pathlib import Path
import numpy as np
from rank_bm25 import BM25Okapi

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "baseline")); sys.path.insert(0, str(ROOT / "selfgraph_rag"))
from embedders import get_embedder
from ontology import expand

TOK = re.compile(r"[a-z0-9]+")
tok = lambda t: TOK.findall(t.lower())


def pages_from(order, chunks, n=30):
    seen, out = set(), []
    for j in order:
        h = f"{chunks[j]['doc']}#p{chunks[j]['page']}"
        if h not in seen:
            seen.add(h); out.append(h)
        if len(out) >= n:
            break
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=str(ROOT / "data"))
    ap.add_argument("--dump", required=True)
    ap.add_argument("--results", default=str(ROOT / "results" / "selfgraph_ontology_statements_sections.json"))
    ap.add_argument("--out", default=str(ROOT / "kaggle" / "selfgraph-finance-bundle.zip"))
    a = ap.parse_args()
    data = Path(a.data)
    chunks = [json.loads(l) for l in open(data / "chunks.jsonl")]
    qs = [json.loads(l) for l in open(data / "questions.jsonl")]
    dump = {r["id"]: r for r in json.load(open(a.dump))}
    top10 = {r["id"]: r["top10"] for r in json.load(open(a.results))["per_question"]}
    emb = get_embedder("wordllama")
    C = np.load(data / "emb_wordllama.npy")
    Q = emb([q["question"] for q in qs])
    vec = np.argsort(-(Q @ C.T), axis=1)[:, :400]
    bm = BM25Okapi([tok(c["text"]) for c in chunks])
    cands = {}
    for i, q in enumerate(qs):
        g = dump[q["id"]]
        cands[q["id"]] = {
            # the published top 10 first, then deeper graph candidates for the reranker
            "selfgraph": (top10[q["id"]] + [h for h in (f"{d}#p{p}" for d, p in g["ranked"]) if h not in top10[q["id"]]])[:30],
            "selfgraph_routed": g["docs"],
            "vector_wordllama": pages_from(vec[i], chunks),
            "bm25": pages_from(np.argsort(-bm.get_scores(tok(q["question"])))[:400], chunks),
        }
    with zipfile.ZipFile(a.out, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("candidates.json", json.dumps(cands))
        for f in ["questions.jsonl", "pages.jsonl", "chunks.jsonl"]:
            z.write(data / f, f)
    print(a.out, Path(a.out).stat().st_size // 1_000_000, "MB")


if __name__ == "__main__":
    main()
