"""Finance term ontology: question wording -> the line-item wording filings use.
Applied as query expansion before the graph's passage search (SelfGraph schema-synonym idea)."""
import re

SYNONYMS = {
    "capital expenditure": "purchases of property plant and equipment capital expenditures",
    "capex": "purchases of property plant and equipment capital expenditures",
    "cash from operations": "net cash provided by operating activities",
    "operating cash flow": "net cash provided by operating activities",
    "free cash flow": "net cash provided by operating activities purchases of property plant and equipment",
    "revenue": "net sales total revenues",
    "topline": "net sales revenues",
    "net income": "net income attributable",
    "net profit": "net income",
    "ppne": "property plant and equipment net",
    "pp&e": "property plant and equipment",
    "fixed assets": "property plant and equipment net",
    "cogs": "cost of sales cost of goods sold",
    "gross margin": "gross profit cost of sales net sales",
    "operating margin": "operating income net sales",
    "ebitda": "operating income depreciation and amortization",
    "inventory turnover": "cost of sales inventories",
    "quick ratio": "cash and cash equivalents accounts receivable total current liabilities",
    "current ratio": "total current assets total current liabilities",
    "working capital": "total current assets total current liabilities",
    "dividend": "dividends paid cash dividends declared per share",
    "share repurchase": "purchases of treasury stock repurchases of common stock",
    "buyback": "purchases of treasury stock repurchases of common stock",
    "effective tax rate": "effective tax rate provision for income taxes income before income taxes",
    "interest expense": "interest expense",
    "debt": "long-term debt total debt",
    "liquidity": "cash and cash equivalents liquidity and capital resources credit facility",
    "segment": "segment operating income net sales by segment",
    "acquisition": "acquisitions business combinations acquired",
    "days payable outstanding": "accounts payable cost of sales",
    "dpo": "accounts payable cost of sales",
    "days sales outstanding": "accounts receivable net sales",
    "return on assets": "net income total assets",
    "roa": "net income total assets",
    "return on equity": "net income total shareholders equity",
    "eps": "earnings per share diluted",
    "sg&a": "selling general and administrative expenses",
    "guidance": "outlook guidance expects full year",
    "cash flow statement": "consolidated statements of cash flows",
    "income statement": "consolidated statements of income operations",
    "p&l": "consolidated statements of income operations",
    "balance sheet": "consolidated balance sheets",
}

_PAT = re.compile("|".join(re.escape(k) for k in sorted(SYNONYMS, key=len, reverse=True)), re.I)


def expand(q: str) -> str:
    extra = {SYNONYMS[m.group(0).lower()] for m in _PAT.finditer(q)}
    return q + (" " + " ".join(sorted(extra)) if extra else "")


# Which primary statement a question needs, from textbook definitions of each metric.
STATEMENT_NAMED = [("cashflow", r"cash ?flows? statement|statements? of cash flows?"),
                   ("income", r"income statement|statements? of (income|operations|earnings)|p&l|profit and loss"),
                   ("balance", r"balance sheet|statements? of financial (position|condition)")]
STATEMENT_CONCEPTS = [
    ("income+balance", r"turnover|days (payable|sales|inventory)|\bdpo\b|\bdso\b|\bdio\b|return on (assets|equity)|\broa\b|\broe\b"),
    ("cashflow+income", r"free cash ?flow|fcf|cash conversion|capital[- ]intensive"),
    ("cashflow", r"capex|capital expenditure|purchases? of (property|pp&e)|cash from operations|operating cash flow"
                 r"|(operating|investing|financing) activities"
                 r"|dividends? paid|repurchase|buyback|depreciation"),
    ("balance", r"inventor(y|ies)|receivable|payable|working capital|current ratio|quick ratio|total assets|\bdebt\b"
                r"|liabilities|shareholders'? equity|cash and cash equivalents|goodwill|pp&e|property, plant"),
    ("income", r"revenue|net sales|\bsales\b|cogs|cost of (goods|sales|revenue)|gross (margin|profit)|operating (income|margin|profit)"
               r"|net (income|earnings|profit)|ebitda?|\beps\b|earnings per share|effective tax|interest expense|sg&a"),
]


def statements_for(q: str):
    """Statements a question needs, named ones first. [] for questions that are not about figures."""
    ql, out = q.lower(), []
    for k, rx in STATEMENT_NAMED:
        if re.search(rx, ql) and k not in out:
            out.append(k)
    for ks, rx in STATEMENT_CONCEPTS:
        if re.search(rx, ql):
            out += [k for k in ks.split("+") if k not in out]
    return out


# Which part of a filing a question needs (sections.py finds where each part is). From the SEC forms:
# MD&A explains changes, Item 1 describes the business, the cover page lists registered securities, and so on.
SECTION_CONCEPTS = [
    ("cover", r"registered|securities exchange|trading symbol|listed on"),
    ("event", r"\b8-?k\b|agenda"),
    ("mdna+results", r"\bdr[oi]ve\b|\bdrivers?\b|\bdriving\b|\bwhy\b|\breasons?\b|explain|attributable to|performance"
                     r"|effective tax rate"),
    ("segments", r"segment|geograph|\bregions?\b|product categor|categories|business lines?|more than \d+ ?% of"),
    ("business", r"\bproducts?\b|\bservices\b|industry|operates? in|customers|competitors?|cyclical|seasonal"
                 r"|business model|production rates?|forecast"),
    ("risk", r"concentration|\brisks?\b"),
    ("legal", r"legal|litigation|lawsuits?|investigations?|settlements?"),
    ("equity", r"dividend|repurchase|buyback"),
    ("acquisitions", r"acquisitions?|acquired|\bm&a\b|mergers?"),
    ("restructuring", r"restructuring"),
    ("liquidity", r"liquidity|credit facilit|retain"),
]
# Questions answered in the narrative rather than the statements: what drove a change, the effective tax rate
# (a ratio MD&A states), and the registered securities listed on the cover page.
EXPLAIN = re.compile(r"\bdr[oi]ve\b|\bdrivers?\b|\bwhy\b|\breasons?\b|explain|effective tax rate"
                     r"|registered|securities exchange", re.I)


# FinanceBench-style instructions ("If X is not a useful metric ..., then state that and explain why") are about
# how to answer, not where to look, so they are dropped before matching sections.
INSTRUCTION = re.compile(r"\bif [^.?]*?\bis not (a )?(useful|relevant|appropriate|meaningful)[^.?]*[.?]?", re.I)


def sections_for(q: str):
    """Filing sections a question points to, in order. [] when nothing in the question names one."""
    ql, out = INSTRUCTION.sub(" ", q).lower(), []
    for ks, rx in SECTION_CONCEPTS:
        if re.search(rx, ql):
            out += [k for k in ks.split("+") if k not in out]
    return out


def explains(q: str) -> bool:
    """Questions that ask what drove a change want the narrative (MD&A) before the statements."""
    return bool(EXPLAIN.search(INSTRUCTION.sub(" ", q)))
