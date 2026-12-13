"""Parse FinanceBench PDFs into page records and overlapping chunks.

Usage: python baseline/ingest.py --financebench PATH --out data/
"""
import argparse, json, re
from pathlib import Path

import pymupdf


def clean(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def chunk_page(text: str, size: int, overlap: int):
    words = text.split()
    if not words:
        return []
    step = max(1, size - overlap)
    return [" ".join(words[i:i + size]) for i in range(0, max(1, len(words) - overlap), step)]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--financebench", required=True, help="path to a financebench checkout")
    ap.add_argument("--out", default="data")
    ap.add_argument("--chunk-words", type=int, default=250)
    ap.add_argument("--overlap", type=int, default=50)
    a = ap.parse_args()

    fb, out = Path(a.financebench), Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    qs = [json.loads(l) for l in open(fb / "data/financebench_open_source.jsonl")]
    docs = sorted({q["doc_name"] for q in qs})

    n_pages = n_chunks = 0
    with open(out / "pages.jsonl", "w") as fp, open(out / "chunks.jsonl", "w") as fc:
        for d in docs:
            pdf = pymupdf.open(fb / "pdfs" / f"{d}.pdf")
            for i, page in enumerate(pdf):  # FinanceBench page numbers are 0-indexed
                text = clean(page.get_text())
                fp.write(json.dumps({"doc": d, "page": i, "text": text}) + "\n")
                n_pages += 1
                for j, c in enumerate(chunk_page(text, a.chunk_words, a.overlap)):
                    fc.write(json.dumps({"id": f"{d}#p{i}#c{j}", "doc": d, "page": i, "text": c}) + "\n")
                    n_chunks += 1

    with open(out / "questions.jsonl", "w") as fq:
        for q in qs:
            fq.write(json.dumps({
                "id": q["financebench_id"], "question": q["question"], "answer": q["answer"],
                "type": q["question_type"], "doc": q["doc_name"], "company": q["company"],
                "gold": [[e["doc_name"], e["evidence_page_num"]] for e in q["evidence"]],
            }) + "\n")
    print(f"{len(docs)} docs, {n_pages} pages, {n_chunks} chunks, {len(qs)} questions -> {out}")


if __name__ == "__main__":
    main()
