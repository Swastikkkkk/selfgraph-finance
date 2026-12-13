"""Financial-statement pages: find each filing's income statement, balance sheet and cash flow statement
pages, and store them in the catalog graph as Statement entities linked Filing -[HAS_STATEMENT]-> Statement.

Detection is a header rule (the statement title near the top of a page that is mostly figures), no labels used.
"""
import re

KINDS = {"income": "income statement", "balance": "balance sheet", "cashflow": "cash flow statement"}
HEADERS = {
    "income": re.compile(r"statements? of (consolidated )?(income|operations|earnings)(?! and comprehensive)|income statements?\b"
                         r"|statements? of (consolidated )?(net )?income\b", re.I),
    "balance": re.compile(r"balance sheets?|statements? of financial (position|condition)", re.I),
    "cashflow": re.compile(r"statements? of (consolidated )?cash flows?|cash flows? statements?", re.I),
}
NUM = re.compile(r"\(?\$?\d[\d,]*\.?\d*\)?")
SKIP = re.compile(r"notes to (the )?(condensed )?consolidated|index to|comprehensive income", re.I)


def classify(text: str):
    head = text[:350]
    if SKIP.search(head) and not re.search(r"consolidated (statements?|balance)", head[:120], re.I):
        return []
    if len(NUM.findall(text)) < 60:  # statements are tables of figures
        return []
    return [k for k, rx in HEADERS.items() if rx.search(head)]


def filing_id(doc: str) -> str:
    return "filing:" + doc.lower().replace("_", "-")


def statement_facts(pages):
    """pages: iterable of {"doc", "page", "text"}. Returns SelfGraph facts for Statement entities."""
    found = {}
    for p in pages:
        for k in classify(p["text"] or ""):
            found.setdefault((p["doc"], k), []).append(p["page"])
    entities, relations = [], []
    for (doc, k), pg in sorted(found.items()):
        sid = f"statement:{doc.lower().replace('_', '-')}:{k}"
        entities.append({"id": sid, "type": "Statement", "name": f"{doc} {KINDS[k]}",
                         "properties": {"doc": doc, "kind": k, "pages": sorted(pg)}})
        relations.append({"from_entity": filing_id(doc), "type": "HAS_STATEMENT", "to_entity": sid})
    return {"entities": entities, "relations": relations}


def page_index(pages):
    """{(doc, page): [kinds]} for every statement page in the corpus."""
    idx = {}
    for p in pages:
        ks = classify(p["text"] or "")
        if ks:
            idx[(p["doc"], p["page"])] = ks
    return idx


def hoist(ranked, kinds, idx, per_kind: int = 2):
    """No-graph control: move pages of the needed statement kinds to the front of a flat ranking."""
    if not kinds:
        return ranked
    front = []
    for k in kinds:
        front += [h for h in ranked if k in idx.get(h, []) and h not in front][:per_kind]
    return front + [h for h in ranked if h not in front]
