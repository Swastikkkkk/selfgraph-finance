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


# A primary statement opens with its own title, e.g. "Consolidated Statements of Earnings" or
# "3M Company and Subsidiaries Consolidated Statement of Income". Tables in MD&A or the notes that only
# mention a statement ("Selected Income Statement Data", "Statement of Earnings Location") do not.
PRIMARY = {k: re.compile(r"\b(consolidated|condensed|combined)\b[\w\s,]{0,25}?(?:" + rx.pattern + ")", re.I)
           for k, rx in HEADERS.items()}


PROSE = re.compile(r"\b(the|our|in|on|with|of|should|be|read|are|is|this|into|which|presents?|following|from|see|refer)\b")  # lowercase only: a CAPS title is not prose
LEAD = re.compile(r"^\s*(table of contents|index to [\w\s]+?statements)\s*", re.I)


def is_primary(text: str, kind: str) -> bool:
    """The page opens with the statement's own title, not a sentence that mentions it."""
    t = LEAD.sub("", text)
    m = PRIMARY[kind].search(t[:160])
    return bool(m) and m.group(0)[0].isupper() and not PROSE.search(t[:m.start()])


def classify(text: str):
    return list(classify_strength(text))


def classify_strength(text: str):
    """{kind: is_primary} for the statement kinds a page holds."""
    head = text[:350]
    if SKIP.search(head) and not re.search(r"consolidated (statements?|balance)", head[:120], re.I):
        return {}
    n = len(NUM.findall(text))
    out = {}
    for k, rx in HEADERS.items():
        primary = is_primary(text, k)
        if rx.search(head) and n >= (40 if primary else 60):  # statements are tables of figures
            out[k] = primary
    return out


def filing_id(doc: str) -> str:
    return "filing:" + doc.lower().replace("_", "-")


def statement_facts(pages):
    """pages: iterable of {"doc", "page", "text"}. Returns SelfGraph facts for Statement entities."""
    found, primary = {}, {}
    for p in pages:
        for k, strong in classify_strength(p["text"] or "").items():
            found.setdefault((p["doc"], k), []).append(p["page"])
            if strong:
                primary.setdefault((p["doc"], k), []).append(p["page"])
    entities, relations = [], []
    for (doc, k), pg in sorted(found.items()):
        sid = f"statement:{doc.lower().replace('_', '-')}:{k}"
        entities.append({"id": sid, "type": "Statement", "name": f"{doc} {KINDS[k]}",
                         "properties": {"doc": doc, "kind": k, "pages": sorted(pg),
                                        "primary": sorted(primary.get((doc, k), []))}})
        relations.append({"from_entity": filing_id(doc), "type": "HAS_STATEMENT", "to_entity": sid})
    return {"entities": entities, "relations": relations}


def page_index(pages):
    """{(doc, page): [kinds]} for every statement page in the corpus."""
    idx = {}
    for p in pages:
        ks = classify_strength(p["text"] or "")
        if ks:
            idx[(p["doc"], p["page"])] = ks
    return idx


def hoist(ranked, kinds, idx, per_kind: int = 2):
    """No-graph control: move pages of the needed statement kinds to the front of a flat ranking."""
    if not kinds:
        return ranked
    front = []
    for k in kinds:  # primary statement pages first, then the rest in ranking order
        cand = [h for h in ranked if k in idx.get(h, {}) and h not in front]
        front += sorted(cand, key=lambda h: not idx[h][k])[:per_kind]
    return front + [h for h in ranked if h not in front]
