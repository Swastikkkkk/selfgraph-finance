"""Finance ontology for the catalog graph: companies, tickers/aliases, filings."""
import json
import re
from pathlib import Path

ALIASES = {
    "3M": ["MMM", "3M Company"], "AES Corporation": ["AES"], "AMD": ["Advanced Micro Devices"],
    "Activision Blizzard": ["ATVI", "Activision"], "Adobe": ["ADBE"], "Amazon": ["AMZN"], "Amcor": ["AMCR"],
    "American Express": ["AXP", "Amex"], "American Water Works": ["AWK", "American Water"],
    "Best Buy": ["BBY", "BestBuy"], "Block": ["SQ", "Square"], "Boeing": ["BA"], "CVS Health": ["CVS"],
    "Coca-Cola": ["KO", "Coca Cola", "CocaCola"], "Corning": ["GLW"], "Costco": ["COST"],
    "Foot Locker": ["FL", "FootLocker"], "General Mills": ["GIS"], "JPMorgan": ["JPM", "JP Morgan", "JPMorgan Chase"],
    "Johnson & Johnson": ["JNJ", "J&J", "JnJ"], "Kraft Heinz": ["KHC", "Kraft"], "Lockheed Martin": ["LMT", "Lockheed"],
    "MGM Resorts": ["MGM"], "Microsoft": ["MSFT"], "Netflix": ["NFLX"], "Nike": ["NKE"], "Paypal": ["PYPL", "PayPal"],
    "PepsiCo": ["PEP", "Pepsico", "Pepsi"], "Pfizer": ["PFE"], "Ulta Beauty": ["ULTA", "Ulta"], "Verizon": ["VZ"],
    "Walmart": ["WMT", "Wal-Mart"],
}

TYPE_NAMES = {"10k": "10-K", "10q": "10-Q", "8k": "8-K", "Earnings": "Earnings release"}


def load_filings(financebench: Path, needed: set[str]):
    info = [json.loads(l) for l in open(financebench / "data/financebench_document_information.jsonl")]
    out = []
    for i in info:
        if i["doc_name"] not in needed:
            continue
        q = re.search(r"(\d{4})Q(\d)", i["doc_name"])
        date = re.search(r"dated[-_](\d{4}-\d{2}-\d{2})", i["doc_name"])
        out.append({
            "doc": i["doc_name"], "company": i["company"], "doc_type": i["doc_type"],
            "fiscal_year": int(i["doc_period"]), "quarter": int(q.group(2)) if q else None,
            "date": date.group(1) if date else None, "sector": i["gics_sector"],
        })
    return out


def catalog_facts(filings):
    entities, relations, seen = [], [], set()
    for f in filings:
        cid = "company:" + re.sub(r"[^a-z0-9]+", "-", f["company"].lower()).strip("-")
        if cid not in seen:
            seen.add(cid)
            entities.append({"id": cid, "type": "Company", "name": f["company"],
                             "aliases": ALIASES.get(f["company"], []), "properties": {"sector": f["sector"]}})
        label = f"{f['company']} {f['fiscal_year']}" + (f" Q{f['quarter']}" if f["quarter"] else "") + f" {TYPE_NAMES[f['doc_type']]}"
        fid = "filing:" + f["doc"].lower().replace("_", "-")
        entities.append({"id": fid, "type": "Filing", "name": label,
                         "aliases": [f["doc"], f"FY{f['fiscal_year']} {TYPE_NAMES[f['doc_type']]}"],
                         "properties": {k: v for k, v in f.items() if v is not None}})
        relations.append({"from_entity": cid, "type": "FILED", "to_entity": fid,
                          "event_time": f["date"] or f"{f['fiscal_year']}-12-31"})
    return {"entities": entities, "relations": relations}
