"""Read headline figures out of the statement pages SelfGraph's statement step found.

Statement tables arrive as flattened text ("Total revenue 5,854,430 4,795,511 4,147,065"), which no text
extractor turns into facts, so this reads them with the ontology's line-item synonyms: the column years come
from the statement header and each line item takes as many numbers as there are columns.
Annual reports only (10-K): a 10-Q mixes quarter and year-to-date columns.
"""
import re

# Line items, longest label first. Each label is a synonym in the ontology (see product.py).
METRICS = {
    "income": {
        "revenue": ["total operating revenues", "operating revenues", "total net revenues", "total net revenue", "total revenues", "total revenue", "total net sales", "net revenues",
                    "net revenue", "net sales", "revenues", "revenue", "sales to customers"],
        "gross_profit": ["gross profit", "gross margin"],
        "operating_income": ["operating income (loss)", "operating income", "income from operations", "operating profit"],
        "net_income": ["net income (loss) attributable to", "net income attributable to", "net earnings attributable to", "net income", "net earnings"],
    },
    "balance": {
        "cash": ["cash and cash equivalents"],
        "total_assets": ["total assets"],
        "total_liabilities": ["total liabilities"],
        "equity": ["total stockholders' equity", "total shareholders' equity", "total stockholders’ equity", "total shareholders’ equity", "total equity"],
    },
    "cashflow": {
        "operating_cash_flow": ["net cash provided by operating activities", "net cash provided by (used in) operating activities",
                                "net cash from operating activities", "cash provided by operations", "net cash provided by operations"],
        "capex": ["purchases of property, plant and equipment", "purchases of property, plant, and equipment", "capital expenditures",
                  "purchases of property and equipment", "additions to property, plant and equipment", "payments for property, plant and equipment",
                  "expenditures for property, plant and equipment"],
        "dividends": ["cash dividends paid", "dividends paid"],
    },
}
LABEL = {"revenue": "Revenue", "gross_profit": "Gross profit", "operating_income": "Operating income", "net_income": "Net income",
         "cash": "Cash and equivalents", "total_assets": "Total assets", "total_liabilities": "Total liabilities", "equity": "Shareholders' equity",
         "operating_cash_flow": "Operating cash flow", "capex": "Capital expenditure", "dividends": "Dividends paid"}

NUM = r"(?:\$\s*)?(?:\(\s*[\d,]+(?:\.\d+)?\s*\)|-?[\d,]*\d(?:\.\d+)?|—|–|-)"


def scale_of(text):
    t = text[:600].lower()
    if re.search(r"in thousands|\(thousands|000s omitted|\$000", t):
        return 0.001
    if re.search(r"in billions", t):
        return 1000.0
    return 1.0  # millions is the norm


def column_years(text):
    """Fiscal years of the columns, read from the header before the first line item."""
    head = text[:700]
    years = []
    for y in re.findall(r"(?<![\d,.$])((?:19|20)\d\d)(?![\d,])", head):
        y = int(y)
        if y not in years:
            years.append(y)
    # keep the leading run of consecutive years; most headers list newest first, some (Amazon) oldest first
    run, step = years[:1], 0
    for y in years[1:]:
        d = y - run[-1]
        if abs(d) == 1 and (not step or d == step):
            run.append(y)
            step = d
        elif len(run) >= 2:
            break
        else:
            run, step = [y], 0
    return run if len(run) >= 2 else []


def to_num(tok):
    tok = tok.replace("$", "").replace(" ", "")
    if tok in ("—", "–", "-"):
        return 0.0
    neg = tok.startswith("(")
    v = float(tok.strip("()").replace(",", ""))
    return -v if neg else v


def read_statement(text, kind):
    """{metric: {"label", "values": {year: value in $M}, "quote"}} for one statement page."""
    text = re.sub(r"(?:\s?\.){3,}", " ", text)  # dot leaders: "Total revenue......... $ 4,795,511"
    years = column_years(text)
    if not years:
        return {}
    n, scale, low = len(years), scale_of(text), text.lower()
    out = {}
    for key, labels in METRICS[kind].items():
        for lab in labels:
            for m in re.finditer(re.escape(lab), low):
                # a row label starts a row: capitalised, not inside a sentence or a longer label
                if not text[m.start()].isupper() or (m.start() and re.match(r"[\w-]", text[m.start() - 1])):
                    continue
                rest = text[m.end(): m.end() + 260]
                if re.match(r"\s*,?\s*and\b|\s*:", rest):  # "total liabilities and equity", a heading
                    continue
                # allow a short tail on the label ("attributable to 3M", ", net") before the numbers
                mm = re.match(r"(?:[^\d$(—–]|\d+[A-Za-z]){0,48}?(?:\s*\([A-Za-z&.]{2,10}\))?\s*((?:" + NUM + r"\s*){" + str(n) + r"})", rest)
                if not mm or re.search(r"\bper\b|\bshare|controlling", mm.group(0)[:70].lower()):
                    continue
                toks = re.findall(NUM, mm.group(1))[:n]
                if len(toks) < n or all(t in ("—", "–", "-") for t in toks):
                    continue
                vals = [to_num(t) * scale for t in toks]
                if max(abs(v) for v in vals) < 1:  # a per-share row or a footnote number
                    continue
                if key == "capex" or key == "dividends":
                    vals = [abs(v) for v in vals]
                out[key] = {"label": LABEL[key], "values": dict(zip(years, vals)), "quote": text[m.start(): m.end() + mm.end()].strip()[:220]}
                break
            if key in out:
                break
    return out
