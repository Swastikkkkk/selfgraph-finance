"""Builds demo/explorer/data.json for the results explorer page from the saved runs in results/."""
import json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "selfgraph_rag"))
from ontology import sections_for, statements_for

LABEL = {"income": "income statement", "balance": "balance sheet", "cashflow": "cash flow statement",
         "mdna": "MD&A", "results": "results of operations", "liquidity": "liquidity", "business": "Item 1 business",
         "risk": "risk factors", "legal": "legal proceedings", "equity": "market for equity", "segments": "segments note",
         "acquisitions": "acquisitions note", "restructuring": "restructuring note", "cover": "cover page", "event": "8-K item",
         "financials": "financial statements"}
qs = [json.loads(l) for l in open(ROOT / "data/questions.jsonl")]
pages = {}
for l in open(ROOT / "data/pages.jsonl"):
    r = json.loads(l); pages[f"{r['doc']}#p{r['page']}"] = r["text"]
dump = {r["id"]: r for r in json.load(open(ROOT / "kaggle/graph_rankings.json"))}
sg = {r["id"]: r for r in json.load(open(ROOT / "results/selfgraph_ontology_statements_sections.json"))["per_question"]}
vec = {r["id"]: r for r in json.load(open(ROOT / "results/vector_rag_wordllama.json"))["per_question"]}
snip = lambda h: re.sub(r"\s+", " ", pages.get(h, ""))[:320]
out = []
for q in qs:
    d, s = dump[q["id"]], sg[q["id"]]
    kinds, secs = statements_for(q["question"]), sections_for(q["question"])
    tag = {}
    for k, (pg, _) in d["st"].items():
        if k in kinds:
            for p in pg:
                tag.setdefault(f"{d['docs'][0]}#p{p}", LABEL.get(k, k))
    for k in secs:
        for p in d["secs"].get(k, []):
            tag.setdefault(f"{d['docs'][0]}#p{p}", LABEL.get(k, k))
    gold = [f"{a}#p{b}" for a, b in q["gold"]]
    row = lambda h: {"id": h, "tag": tag.get(h, ""), "gold": h in gold, "text": snip(h)}
    out.append({"id": q["id"], "q": q["question"], "a": q["answer"], "type": q["type"], "company": q["company"],
                "doc": q["doc"], "routed": d["docs"][:2], "needs": [LABEL.get(k, k) for k in kinds],
                "sections": [LABEL.get(k, k) for k in secs],
                "sg": [row(h) for h in s["top10"][:5]], "vec": [row(h) for h in vec[q["id"]]["top10"][:5]],
                "gold": [row(h) for h in gold[:2]],
                "rank": next((i + 1 for i, h in enumerate(s["top10"]) if h in gold), None),
                "vrank": next((i + 1 for i, h in enumerate(vec[q["id"]]["top10"]) if h in gold), None)})
summ = {k: json.load(open(ROOT / f"results/{k}.json"))["summary"] for k in
        ["vector_rag_wordllama", "bm25", "hybrid_bm25_ontology_wordllama", "selfgraph_ontology", "selfgraph_ontology_statements", "selfgraph_ontology_statements_sections"]}
Path(__file__).with_name("data.json").write_text(json.dumps({"questions": out, "summary": summ}, separators=(",", ":")))
print(len(out), Path(__file__).with_name("data.json").stat().st_size // 1000, "KB")
