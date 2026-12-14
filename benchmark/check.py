"""Check the numbers in results/ against benchmark/expected.json (the numbers README.md reports).

Usage: python benchmark/check.py [--tol 0.005]
Exit code 0 if every number is within tolerance, 1 otherwise.
"""
import argparse, json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def actual(fname, key):
    d = json.load(open(ROOT / "results" / fname))
    if fname == "company_split.json":
        half, metric = key.split("_", 1)
        return d["systems"]["selfgraph_ontology_statements_sections"][half][metric]
    return d["summary"][key]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--tol", type=float, default=0.005)
    tol = ap.parse_args().tol
    expected = json.load(open(Path(__file__).with_name("expected.json")))
    bad = 0
    for fname, spec in expected.items():
        print(f"\n{spec['label']}  ({fname})")
        for key, want in spec.items():
            if key == "label":
                continue
            try:
                got = actual(fname, key)
            except (FileNotFoundError, KeyError):
                print(f"  {key:24s} expected {want:.3f}  MISSING"); bad += 1; continue
            ok = abs(got - want) <= tol
            bad += not ok
            print(f"  {key:24s} expected {want:.3f}  got {got:.3f}  {'ok' if ok else 'DIFFERENT'}")
    print("\nAll numbers match README.md." if not bad else f"\n{bad} number(s) differ from README.md.")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
