"""Tuned vs untouched companies. The section step and the stricter statement titles were written while reading
failures from the first 16 companies (alphabetical: 3M .. Costco) only. This prints every system's scores on
those 16 and on the other 16 (Foot Locker .. Walmart), which were not looked at while writing them.

Usage: python evaluation/company_split.py --data data --results results
"""
import argparse, json
from pathlib import Path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default="data")
    ap.add_argument("--results", default="results")
    a = ap.parse_args()
    qs = [json.loads(l) for l in open(Path(a.data) / "questions.jsonl")]
    companies = sorted({q["company"] for q in qs})
    tuned = set(companies[:16])
    out = {"tuned_companies": sorted(tuned), "untouched_companies": sorted(set(companies) - tuned), "systems": {}}
    for f in sorted(Path(a.results).glob("*.json")):
        rows = json.loads(f.read_text()).get("per_question") if f.read_text().lstrip().startswith("{") else None
        if not rows or "page_hit@10" not in rows[0]:
            continue
        by_id = {r["id"]: r for r in rows}
        res = {}
        for name, keep in [("tuned", lambda q: q["company"] in tuned), ("untouched", lambda q: q["company"] not in tuned)]:
            sel = [by_id[q["id"]] for q in qs if keep(q)]
            res[name] = {m: round(sum(r[m] for r in sel) / len(sel), 4) for m in ("page_hit@1", "page_hit@10", "mrr")}
            res[name]["n"] = len(sel)
        out["systems"][f.stem] = res
        print(f"{f.stem:60s} tuned p@1 {res['tuned']['page_hit@1']:.3f} p@10 {res['tuned']['page_hit@10']:.3f}"
              f" | untouched p@1 {res['untouched']['page_hit@1']:.3f} p@10 {res['untouched']['page_hit@10']:.3f}")
    (Path(a.results) / "company_split.json").write_text(json.dumps(out, indent=1))


if __name__ == "__main__":
    main()
