"""Live tickers for SelfGraph Finance (a Vercel Python function at /api/live): fetch a company's annual reports from SEC EDGAR (or take an uploaded PDF),
build its versioned SelfGraph graph on Kuzu, and return what changed between the reports, with every page.

The same build_company as the static site's export (selfgraph_rag/product.py), so a live company reads exactly
like the 31 on the site: figures with their pages, restatements, certified figures and the risk factor diff.
"""
import asyncio, os, re, shutil, sys, tempfile, time
from html import unescape
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent / "_sg"))  # copies of selfgraph_rag/{product,figures,statements,sections}.py

import io

from pypdf import PdfReader
import httpx
from bs4 import BeautifulSoup
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.gzip import GZipMiddleware
from selfgraph import KuzuStore, SelfGraph

from product import build_company, slug
from sections import section_spans
from statements import statement_facts

UA = os.environ.get("SEC_USER_AGENT", "SelfGraph Finance research demo (open-source; github.com/Swastikkkkk/selfgraph-finance)")
MAX_REPORTS, MAX_PAGES, MAX_PDF = 3, 400, 4 << 20  # Vercel takes request bodies up to 4.5 MB
app = FastAPI(title="SelfGraph Finance live tickers")
app.add_middleware(GZipMiddleware, minimum_size=2000)
lock = asyncio.Lock()  # one build at a time per instance
cache: dict[str, dict] = {}


# ---------- pages ----------
BREAK = re.compile(r"<[^>]*page-break-(?:before|after)\s*:\s*always[^>]*>", re.I)


def html_pages(html: str) -> list[str]:
    html = re.sub(r"<ix:header>.*?</ix:header>", " ", html, flags=re.S | re.I)
    parts = BREAK.split(html)
    pages = []
    for part in parts:
        soup = BeautifulSoup(part, "lxml")
        for t in soup(["script", "style"]):
            t.decompose()
        text = re.sub(r"\s+", " ", unescape(soup.get_text(" "))).strip()
        if text:
            pages.append(text)
    if len(pages) < 10:  # no page breaks in the markup: cut into page-sized pieces
        text = " ".join(pages)
        pages = [text[i:i + 3500] for i in range(0, len(text), 3500)]
    return pages[:MAX_PAGES]


def filing_row(doc, name, fy, pages):
    st = statement_facts([{"doc": doc, "page": i, "text": t} for i, t in enumerate(pages)])
    statements = {e["properties"]["kind"]: {"pages": e["properties"]["pages"], "primary": e["properties"]["primary"]}
                  for e in st["entities"]}
    sections = section_spans("10k", list(enumerate(pages)))
    return {"doc": doc, "name": name, "fiscal_year": fy, "doc_type": "10k", "n_pages": len(pages),
            "statements": statements, "sections": sections}


async def build(company, aliases, rows, pages):
    path = tempfile.mkdtemp(prefix="sg-")
    try:
        g = SelfGraph(store=KuzuStore(os.path.join(path, "graph")), level="light")
        product = await build_company(company, aliases, rows, load_pages=lambda d: pages[d], graph=g)
    finally:
        shutil.rmtree(path, ignore_errors=True)
    return {"product": product, "filings": rows, "pages": pages, "built_at": int(time.time())}


# ---------- SEC EDGAR ----------
async def sec_get(client, url):
    r = await client.get(url)
    await asyncio.sleep(0.15)  # stay well under SEC's 10 requests a second
    if r.status_code != 200:
        if r.status_code == 403 and "@" not in UA:
            raise HTTPException(503, "SEC EDGAR only serves automated requests that name a contact email, and this deployment has none set (SEC_USER_AGENT). Upload the annual report as a PDF instead.")
        raise HTTPException(502, f"SEC EDGAR answered {r.status_code} for {url.split('/')[2]}")
    return r


@app.get("/api/live")
def health():
    return {"ok": True, "cached": sorted(cache)}


@app.post("/api/live")
async def live(mode: str = Form("ticker"), ticker: str = Form(""), reports: int = Form(3),
               file: UploadFile | None = File(None), company: str = Form(""), fiscal_year: int = Form(0)):
    if mode == "pdf":
        if file is None or not company or not fiscal_year:
            raise HTTPException(400, "Send a PDF with the company name and fiscal year")
        return await pdf(file, company, fiscal_year)
    if not ticker:
        raise HTTPException(400, "Send a ticker")
    return await by_ticker(ticker, reports)


async def by_ticker(ticker, reports):
    t = re.sub(r"[^A-Za-z.\-]", "", ticker).upper()[:10]
    n = max(1, min(MAX_REPORTS, reports))
    key = f"{t}:{n}"
    if key in cache:
        return cache[key]
    async with lock:
        async with httpx.AsyncClient(headers={"User-Agent": UA, "Accept-Encoding": "gzip"}, timeout=60, follow_redirects=True) as c:
            tickers = (await sec_get(c, "https://www.sec.gov/files/company_tickers.json")).json()
            hit = next((v for v in tickers.values() if v["ticker"].upper() == t), None)
            if not hit:
                raise HTTPException(404, f"No SEC registrant with ticker {t}")
            cik = int(hit["cik_str"])
            sub = (await sec_get(c, f"https://data.sec.gov/submissions/CIK{cik:010d}.json")).json()
            company = sub.get("name") or hit["title"]
            rec = sub["filings"]["recent"]
            idx = [i for i, f in enumerate(rec["form"]) if f == "10-K"][:n]
            if not idx:
                raise HTTPException(404, f"{company} has no 10-K in its recent SEC filings")
            rows, pages = [], {}
            for i in reversed(idx):  # oldest first
                acc = rec["accessionNumber"][i].replace("-", "")
                fy = int((rec["reportDate"][i] or rec["filingDate"][i])[:4])
                url = f"https://www.sec.gov/Archives/edgar/data/{cik}/{acc}/{rec['primaryDocument'][i]}"
                pg = html_pages((await sec_get(c, url)).text)
                doc = f"{re.sub(r'[^A-Z0-9]', '', t)}_{fy}_10K"
                pages[doc] = pg
                rows.append(filing_row(doc, f"{company.title() if company.isupper() else company} {fy} 10-K", fy, pg))
        name = company.title() if company.isupper() else company
        out = await build(name, [t, company], rows, pages)
        out["source"] = {"kind": "edgar", "ticker": t, "cik": cik}
        cache[key] = out
        return out


async def pdf(file, company, fiscal_year):
    data = await file.read()
    if len(data) > MAX_PDF:
        raise HTTPException(413, "PDFs up to 4 MB here")
    try:
        pg = [re.sub(r"\s+", " ", p.extract_text() or "").strip() for p in PdfReader(io.BytesIO(data)).pages[:MAX_PAGES]]
    except Exception:
        raise HTTPException(400, "That file could not be read as a PDF")
    name = re.sub(r"\s+", " ", company).strip()[:80] or "Uploaded company"
    doc = f"UPLOAD_{slug(name).upper().replace('-', '')}_{fiscal_year}_10K"
    async with lock:
        out = await build(name, [], [filing_row(doc, f"{name} {fiscal_year} report", fiscal_year, pg)], {doc: pg})
    out["source"] = {"kind": "pdf"}
    return out
