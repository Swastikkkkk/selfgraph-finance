"""Filing sections: where the parts of an SEC filing start and end, stored in the catalog graph as Section
entities linked Filing -[HAS_SECTION]-> Section. The section names come from the SEC forms themselves
(Form 10-K / 10-Q items, the notes to the financial statements, 8-K items), so no labels are used.

A question that asks "what drove the margin change" needs MD&A, "which debt is listed on an exchange" needs
the cover page, "what does the company sell" needs Item 1. The question side of this lives in ontology.py.
"""
import re

ITEM_SECTIONS = {  # Form 10-K / 10-Q item headings
    "business": r"item\s*1\s*[.:\-–—]?\s*business\b",
    "risk": r"item\s*1a\s*[.:\-–—]?\s*risk\s+factors",
    "legal": r"item\s*[13]\s*[.:\-–—]?\s*legal\s+proceedings",
    "equity": r"item\s*5\s*[.:\-–—]?\s*market\s+for\s+(the\s+)?(registrant|company)",
    "mdna": r"item\s*[27]\s*[.:\-–—]?\s*management[’'`s]*\s+discussion",
    "financials": r"item\s*[18]\s*[.:\-–—]?\s*(consolidated\s+)?financial\s+statements",
}
NOTE_SECTIONS = {  # notes to the financial statements and MD&A sub-headings
    "segments": r"segment\s+(information|data|reporting|results)|business\s+segments?\b|reportable\s+segments|geographic\s+(information|operations|areas)",
    "acquisitions": r"acquisitions?(\s+and\s+divestitures?)?\b|business\s+combinations?",
    "restructuring": r"restructuring",
    "legal": r"legal\s+proceedings|litigation|contingencies",
    "results": r"results\s+of\s+operations",
    "liquidity": r"liquidity\s+and\s+capital\s+resources|financial\s+condition\s+and\s+liquidity",
}
ANY_ITEM = re.compile(r"\bitem\s*\d{1,2}[ab]?\s*[.:\-–—]", re.I)
EIGHTK_ITEM = re.compile(r"\bitem\s*\d\.\d\d\b", re.I)
NOTE_HEAD = re.compile(r"\bnote\s*\d{1,2}\s*[.:\-–—]?\s*", re.I)
_ITEM = {k: re.compile(rx, re.I) for k, rx in ITEM_SECTIONS.items()}
_NOTE = {k: re.compile(rx, re.I) for k, rx in NOTE_SECTIONS.items()}
SPAN = {"item": 12, "note": 4}


def _head(text: str) -> str:
    t = re.sub(r"^\s*(table of contents|index to [\w\s]+statements)\s*", "", text or "", flags=re.I)
    return t[:220]


def page_sections(doc_type: str, page: int, text: str):
    """Section kinds that start on this page."""
    if doc_type in ("10k", "10q") and page <= 1:
        out = ["cover"]
    else:
        out = []
    head = _head(text)
    if len(ANY_ITEM.findall(text[:1500])) >= 3:  # table of contents, not a section start
        return out
    if doc_type == "8k" and EIGHTK_ITEM.search(text[:1500]):
        out.append("event")
    for k, rx in _ITEM.items():
        if rx.search(head):
            out.append(k)
    for k, rx in _NOTE.items():
        m = rx.search(head[:120])
        if m and (m.start() < 25 or NOTE_HEAD.search(head[:m.start() + 1])) and k not in out:
            out.append(k)
    return out


def section_spans(doc_type: str, pages):
    """{kind: [pages]} for one filing. pages: [(page, text)] in page order."""
    pages = sorted(pages)
    starts = [(p, page_sections(doc_type, p, t)) for p, t in pages]
    item_starts = [p for p, ks in starts if any(k in ITEM_SECTIONS for k in ks)]
    last = pages[-1][0] if pages else 0
    spans = {}
    for p, ks in starts:
        for k in ks:
            if k == "cover":
                spans.setdefault(k, []).append(p)
                continue
            kind = "item" if (k in ITEM_SECTIONS and _ITEM[k].search(_head(dict(pages)[p]))) else "note"
            nxt = min([s for s in item_starts if s > p], default=last + 1)
            end = min(nxt - 1, p + SPAN[kind] - 1, last) if kind == "item" else min(p + SPAN[kind] - 1, last)
            for q in range(p, end + 1):
                if q not in spans.setdefault(k, []):
                    spans[k].append(q)
    return spans


def section_facts(filings, pages):
    """filings: catalog filings (doc, doc_type); pages: {"doc", "page", "text"}. SelfGraph facts."""
    by_doc = {}
    for p in pages:
        by_doc.setdefault(p["doc"], []).append((p["page"], p["text"] or ""))
    entities, relations = [], []
    for f in filings:
        doc = f["doc"]
        for k, pg in sorted(section_spans(f["doc_type"], by_doc.get(doc, [])).items()):
            sid = f"section:{doc.lower().replace('_', '-')}:{k}"
            entities.append({"id": sid, "type": "Section", "name": f"{doc} {k}",
                             "properties": {"doc": doc, "kind": k, "pages": sorted(pg), "start": min(pg)}})
            relations.append({"from_entity": "filing:" + doc.lower().replace("_", "-"), "type": "HAS_SECTION",
                              "to_entity": sid})
    return {"entities": entities, "relations": relations}
