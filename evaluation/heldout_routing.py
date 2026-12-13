"""Held-out routing test: new questions the routing rules were never tuned on.

The FinanceBench open set is the only public split, and the routing rules were written after reading its misses.
So this script writes a fresh question set from templates: for every filing, questions that name its company
(by full name, ticker or nickname) and its period (FY2022, fiscal 2022, FY22, Q2 2023, a filing date...).
The gold answer is the filing itself. Templates were written before any of them were run.

It scores the right filing at rank 1 for SelfGraph routing, vector RAG and BM25 over the same shared index.
Usage: python evaluation/heldout_routing.py --financebench financebench --data data --graphs graphs
"""
import argparse, asyncio, json, random, re, sys, warnings, logging
from collections import defaultdict
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(ROOT / "selfgraph_rag"), str(ROOT / "baseline")]
from catalog import ALIASES, load_filings  # noqa: E402
from evaluate import Router  # noqa: E402
from stores import add_store_args  # noqa: E402

warnings.filterwarnings("ignore"); logging.disable(logging.WARNING)
MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October",
          "November", "December"]

ANNUAL = ["What was {c}'s total revenue in {p}?", "How much did {c} spend on capital expenditures in {p}?",
          "What were the main risk factors {c} described for {p}?", "What was {c}'s operating income for {p}?",
          "How much long-term debt did {c} carry at the end of {p}?", "What did {c} report as net income in {p}?"]
QUARTER = ["What was {c}'s revenue in {p}?", "How did {c}'s gross margin change in {p}?",
           "What did {c} report as diluted EPS for {p}?", "What were {c}'s operating expenses in {p}?"]
EVENT = ["What did {c} announce in the 8-K filed on {d}?", "What event did {c} report in its {d} 8-K filing?"]


def annual_periods(y):
    return [f"FY{y}", f"fiscal {y}", f"fiscal year {y}", f"FY{str(y)[2:]}", f"{y}"]


def quarter_periods(y, q):
    return [f"Q{q} {y}", f"Q{q} of FY{y}", f"the second quarter of {y}".replace("second", ["first", "second", "third", "fourth"][q - 1]),
            f"Q{q} FY{str(y)[2:]}"]


def names(company):
    return [company] + ALIASES.get(company, [])


def make_questions(filings, per_filing, seed=7):
    rnd = random.Random(seed)
    key = defaultdict(list)
    for f in filings:
        key[(f["company"], f["fiscal_year"], f["doc_type"], f["quarter"], f["date"])].append(f["doc"])
    out = []
    for f in filings:
        if len(key[(f["company"], f["fiscal_year"], f["doc_type"], f["quarter"], f["date"])]) > 1:
            continue  # two indistinguishable filings: no single right answer
        for _ in range(per_filing):
            c = rnd.choice(names(f["company"]))
            if f["doc_type"] == "8k" and f["date"]:
                y, m, d = map(int, f["date"].split("-"))
                q = rnd.choice(EVENT).format(c=c, d=f"{MONTHS[m - 1]} {d}, {y}")
            elif f["quarter"]:
                p = rnd.choice(quarter_periods(f["fiscal_year"], f["quarter"]))
                tmpl = rnd.choice(QUARTER)
                if f["doc_type"] == "Earnings":
                    tmpl = tmpl.replace("in {p}", "in its {p} earnings release").replace("for {p}", "in its {p} earnings release")
                q = tmpl.format(c=c, p=p)
            else:
                q = rnd.choice(ANNUAL).format(c=c, p=rnd.choice(annual_periods(f["fiscal_year"])))
            out.append({"question": q, "doc": f["doc"], "doc_type": f["doc_type"]})
    return out


def tok(t):
    return re.findall(r"[a-z0-9]+", t.lower())


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--financebench", default="financebench")
    ap.add_argument("--data", default="data")
    ap.add_argument("--graphs", default="graphs")
    ap.add_argument("--per-filing", type=int, default=4)
    ap.add_argument("--embedder", default="wordllama")
    ap.add_argument("--out", default="results")
    add_store_args(ap)
    a = ap.parse_args()
    data = Path(a.data)
    chunks = [json.loads(l) for l in open(data / "chunks.jsonl")]
    docs = sorted({c["doc"] for c in chunks})
    qs = make_questions(load_filings(Path(a.financebench), set(docs)), a.per_filing)

    from embedders import get_embedder
    from rank_bm25 import BM25Okapi
    emb = get_embedder(a.embedder)
    C = np.load(data / f"emb_{a.embedder.replace(':', '_').replace('/', '_')}.npy")
    Q = emb([q["question"] for q in qs], is_query=True) if getattr(emb, "supports_query", False) else emb([q["question"] for q in qs])
    vec_top = (Q @ C.T).argmax(axis=1)
    bm = BM25Okapi([tok(c["text"]) for c in chunks])

    res = defaultdict(list)
    async with Router(Path(a.graphs), a) as r:
        for i, q in enumerate(qs):
            routed, _ = await r.filings_for(q["question"], 1)
            row = {"selfgraph": routed[:1] == [q["doc"]],
                   "vector": chunks[vec_top[i]]["doc"] == q["doc"],
                   "bm25": chunks[int(np.argmax(bm.get_scores(tok(q["question"]))))]["doc"] == q["doc"]}
            q.update(row)
            for s, v in row.items():
                res[s].append(v); res[f"{q['doc_type']}/{s}"].append(v)
    summary = {k: round(float(np.mean(v)), 4) for k, v in res.items()}
    summary["n_questions"] = len(qs)
    Path(a.out).mkdir(parents=True, exist_ok=True)
    (Path(a.out) / "heldout_routing.json").write_text(json.dumps({"summary": summary, "questions": qs}, indent=1))
    print(json.dumps(summary, indent=1))


if __name__ == "__main__":
    asyncio.run(main())
