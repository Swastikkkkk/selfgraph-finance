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
