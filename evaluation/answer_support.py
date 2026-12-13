"""Does the retrieved context hold the figures an analyst needs? (LLM-free proxy for answerability)

For each question, the "needed figures" are the numbers in FinanceBench's gold evidence text (years and
numbers under three digits left out). A system's context is its top-k pages. We report the share of needed
figures found anywhere in that context, and the share of questions where at least 80% of them are there.

Usage: python evaluation/answer_support.py --financebench financebench --data data --results results --k 5
"""
import argparse, json, re
from pathlib import Path

import numpy as np

NUM = re.compile(r"\d[\d,]*(?:\.\d+)?")


def figures(text):
    out = set()
    for n in NUM.findall(text or ""):
        n = n.replace(",", "").rstrip(".")
        digits = n.replace(".", "")
        if len(digits) < 3 or (len(n) == 4 and n.isdigit() and 1990 <= int(n) <= 2035):
            continue
        out.add(n)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--financebench", default="financebench")
    ap.add_argument("--data", default="data")
    ap.add_argument("--results", default="results")
    ap.add_argument("--k", type=int, default=5)
    a = ap.parse_args()
    fb = {}
    for l in open(Path(a.financebench) / "data/financebench_open_source.jsonl"):
        d = json.loads(l)
        fb[d["financebench_id"]] = set().union(*(figures(e["evidence_text"]) for e in d["evidence"]))
    page_figs = {}
    for l in open(Path(a.data) / "pages.jsonl"):
        r = json.loads(l)
        page_figs[f"{r['doc']}#p{r['page']}"] = figures(r["text"])
    out = {}
    for f in sorted(Path(a.results).glob("*.json")):
        res = json.loads(f.read_text())
        rows = res.get("per_question") or []
        if not rows or "top10" not in rows[0]:
            continue
        rec, full = [], []
        for row in rows:
            need = fb.get(row["id"]) or set()
            if not need:
                continue
            have = set().union(*(page_figs.get(p, set()) for p in row["top10"][:a.k]))
            r = len(need & have) / len(need)
            rec.append(r); full.append(r >= 0.8)
        out[f.stem] = {"figure_recall": round(float(np.mean(rec)), 4), "supported_share": round(float(np.mean(full)), 4), "n": len(rec)}
    (Path(a.results) / f"answer_support_at{a.k}.json").write_text(json.dumps(out, indent=1))
    for k, v in out.items():
        print(f"{k:45s} {v}")


if __name__ == "__main__":
    main()
