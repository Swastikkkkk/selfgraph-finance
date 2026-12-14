// SelfGraph Finance retrieval, ported from selfgraph_rag/evaluate.py and ontology.py to run in the browser.
// Same steps: route to the company and filing over the catalog graph, BM25 passage search inside the filing over
// the chunks SelfGraph stored (same tokens, stems and BM25 constants), then the section and statement steps.

// ---------- ontology.py ----------
export const SYNONYMS = {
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
};
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const SYN_RX = new RegExp(Object.keys(SYNONYMS).sort((a, b) => b.length - a.length).map(esc).join("|"), "gi");

export function expand(q) {
  const extra = new Set();
  for (const m of q.matchAll(SYN_RX)) extra.add(SYNONYMS[m[0].toLowerCase()]);
  return extra.size ? q + " " + [...extra].sort().join(" ") : q;
}

const STATEMENT_NAMED = [
  ["cashflow", /cash ?flows? statement|statements? of cash flows?/],
  ["income", /income statement|statements? of (income|operations|earnings)|p&l|profit and loss/],
  ["balance", /balance sheet|statements? of financial (position|condition)/],
];
const STATEMENT_CONCEPTS = [
  ["income+balance", /turnover|days (payable|sales|inventory)|\bdpo\b|\bdso\b|\bdio\b|return on (assets|equity)|\broa\b|\broe\b/],
  ["cashflow+income", /free cash ?flow|fcf|cash conversion|capital[- ]intensive/],
  ["cashflow", /capex|capital expenditure|purchases? of (property|pp&e)|cash from operations|operating cash flow|(operating|investing|financing) activities|dividends? paid|repurchase|buyback|depreciation/],
  ["balance", /inventor(y|ies)|receivable|payable|working capital|current ratio|quick ratio|total assets|\bdebt\b|liabilities|shareholders'? equity|cash and cash equivalents|goodwill|pp&e|property, plant/],
  ["income", /revenue|net sales|\bsales\b|cogs|cost of (goods|sales|revenue)|gross (margin|profit)|operating (income|margin|profit)|net (income|earnings|profit)|ebitda?|\beps\b|earnings per share|effective tax|interest expense|sg&a/],
];
export function statementsFor(q) {
  const ql = q.toLowerCase(), out = [];
  for (const [k, rx] of STATEMENT_NAMED) if (rx.test(ql) && !out.includes(k)) out.push(k);
  for (const [ks, rx] of STATEMENT_CONCEPTS) if (rx.test(ql)) for (const k of ks.split("+")) if (!out.includes(k)) out.push(k);
  return out;
}
const SECTION_CONCEPTS = [
  ["cover", /registered|securities exchange|trading symbol|listed on/],
  ["event", /\b8-?k\b|agenda/],
  ["mdna+results", /\bdr[oi]ve\b|\bdrivers?\b|\bdriving\b|\bwhy\b|\breasons?\b|explain|attributable to|performance|effective tax rate/],
  ["segments", /segment|geograph|\bregions?\b|product categor|categories|business lines?|more than \d+ ?% of/],
  ["business", /\bproducts?\b|\bservices\b|industry|operates? in|customers|competitors?|cyclical|seasonal|business model|production rates?|forecast/],
  ["risk", /concentration|\brisks?\b/],
  ["legal", /legal|litigation|lawsuits?|investigations?|settlements?/],
  ["equity", /dividend|repurchase|buyback/],
  ["acquisitions", /acquisitions?|acquired|\bm&a\b|mergers?/],
  ["restructuring", /restructuring/],
  ["liquidity", /liquidity|credit facilit|retain/],
];
const EXPLAIN = /\bdr[oi]ve\b|\bdrivers?\b|\bwhy\b|\breasons?\b|explain|effective tax rate|registered|securities exchange/i;
const INSTRUCTION = /\bif [^.?]*?\bis not (a )?(useful|relevant|appropriate|meaningful)[^.?]*[.?]?/gi;
export function sectionsFor(q) {
  const ql = q.replace(INSTRUCTION, " ").toLowerCase(), out = [];
  for (const [ks, rx] of SECTION_CONCEPTS) if (rx.test(ql)) for (const k of ks.split("+")) if (!out.includes(k)) out.push(k);
  return out;
}
export const explains = (q) => EXPLAIN.test(q.replace(INSTRUCTION, " "));

export const STATEMENT_NAMES = { income: "income statement", balance: "balance sheet", cashflow: "cash flow statement" };

// ---------- SelfGraph tokens (selfgraph/retrieval.py, terms.py) ----------
const STOP = new Set("a an and are as at be by did do does for from had has have how in is it its of on or that the their them they to was were what when which who why will with".split(" "));
const SINGULARS = { calories: "calorie", cookies: "cookie", hoodies: "hoodie", movies: "movie", rookies: "rookie", selfies: "selfie", zombies: "zombie", quizzes: "quiz", echoes: "echo", heroes: "hero", potatoes: "potato", tomatoes: "tomato", vetoes: "veto", buses: "bus", statuses: "status", status: "status", analysis: "analysis", news: "news", series: "series", species: "species" };
export function stem(t) {
  if (t in SINGULARS) return SINGULARS[t];
  if (t.endsWith("ies") && t.length > 4) return t.slice(0, -3) + "y";
  if (t.endsWith("es") && t.length > 4) {
    const b = t.slice(0, -2);
    if (/(ss|sh|x|zz|tz)$/.test(b) || (b.endsWith("ch") && b.length > 2 && !"aeiou".includes(b[b.length - 3]))) return b;
  }
  if (t.endsWith("s") && !t.endsWith("ss") && t.length > 3) return t.slice(0, -1);
  return t;
}
const RUN_SPLIT = /[^\p{L}\p{N}\p{M}]+/u;
const CASE_BREAK = /(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])|(?<=[A-Za-z])(?=[0-9])|(?<=[0-9])(?=[a-z])/g;
const CASE_TEST = /(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])|(?<=[A-Za-z])(?=[0-9])|(?<=[0-9])(?=[a-z])/;
const CLITIC = /(?<=[\p{L}\p{N}\p{M}_])n['’ʼ]t(?![\p{L}\p{N}\p{M}_])|(?<=[\p{L}\p{N}\p{M}_])['’ʼ](?:s|ll|re|ve|d|m)(?![\p{L}\p{N}\p{M}_])/gu;
const runs = (s) => s.split(RUN_SPLIT).filter(Boolean);
const codeWords = (s) => [s, ...runs(s).filter((w) => CASE_TEST.test(w)).map((w) => w.replace(CASE_BREAK, " "))].join(" ");
export function tokens(text) {
  const folded = text.normalize("NFC").toLowerCase().normalize("NFC");
  return runs(folded.replace(CLITIC, (m) => (m.startsWith("n") ? m : ""))).filter((t) => !STOP.has(t));
}
export const queryStems = (q) => new Set(tokens(codeWords(q)).map(stem));

// ---------- BM25 over one filing's stored chunks ----------
const K1 = 0.5, B = 0.65;
export function passageSearch(filing, query, k) {
  const terms = queryStems(query);
  const ids = new Map();
  filing.vocab.forEach((s, i) => { if (terms.has(s)) ids.set(i, s); });
  let n = 0, total = 0;
  const df = {};
  for (const t of terms) df[t] = 0;
  const tfOf = (row) => { const tf = {}; for (const [i, c] of row[3]) if (ids.has(i)) tf[ids.get(i)] = c; return tf; };
  for (const row of filing.chunks) {
    if (!row[2]) continue;
    n++; total += row[1];
    for (const t of Object.keys(tfOf(row))) df[t]++;
  }
  if (!n) return [];
  const idf = {};
  for (const [t, d] of Object.entries(df)) idf[t] = Math.log(1 + (n - d + 0.5) / (d + 0.5));
  const avgdl = total / n || 1;
  const hits = [];
  for (const j of filing.hit_rows) {
    const row = filing.chunks[j], tf = tfOf(row);
    const keys = Object.keys(tf);
    if (!keys.length) continue;
    const norm = K1 * (1 - B + (B * row[1]) / avgdl);
    let s = 0;
    for (const t of keys) s += (idf[t] * tf[t] * (K1 + 1)) / (tf[t] + norm);
    hits.push({ row: j, page: row[0], score: Math.round(s * 1e9) / 1e9, matched: keys });
  }
  hits.sort((a, b) => b.score - a.score || a.row - b.row);
  return hits.slice(0, k);
}

// ---------- routing over the catalog graph (evaluate.py) ----------
const YEAR = /\b(?:FY\s?'?|fiscal(?: year)?\s)?((?:19|20)\d{2})\b|\bFY\s?'?(\d{2})\b/gi;
export const yearsIn = (q) => [...q.matchAll(YEAR)].map((m) => (m[1] ? +m[1] : 2000 + +m[2]));
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
const DATE = new RegExp("\\b(" + MONTHS.join("|") + ")\\s+(\\d{1,2}),?\\s+((?:19|20)\\d{2})", "i");
const QUARTER = /\bQ([1-4])\b|\bQ([1-4])\s?(?:FY)?\s?((?:19|20)\d{2})|\b(?:FY)?((?:19|20)\d{2})\s?Q([1-4])\b/i;
export function formHint(q) {
  const ql = q.toLowerCase();
  if (ql.includes("8-k") || ql.includes("8k")) return new Set(["8k"]);
  if (/\bq[1-4]\b|q[1-4]\s?(?:fy)?\s?20\d\d|20\d\dq[1-4]|quarter|10-q|10q/.test(ql)) return new Set(["10q", "Earnings"]);
  if (ql.includes("earnings") || ql.includes("press release")) return new Set(["Earnings"]);
  if (/non[- ]?gaap|\badjusted\b/.test(ql)) return new Set(["Earnings", "10k"]);
  if (ql.includes("10-k") || ql.includes("10k") || ql.includes("annual report")) return new Set(["10k"]);
  return null;
}
const quarterIn = (q) => { const m = q.match(QUARTER); return m ? +[m[1], m[2], m[5]].find(Boolean) : null; };
const dateIn = (q) => { const m = q.match(DATE); return m ? [+m[3], MONTHS.indexOf(m[1].toLowerCase()) + 1, +m[2]] : null; };

export function scoreFiling(f, ys, form, quarter, date, latest) {
  let s = 0;
  if (date) {
    s -= Math.abs(f.fiscal_year - date[0]) * 2;
    if (f.date) {
      const [y, mo, d] = f.date.split("-").map(Number);
      s += 4 - Math.min(4, Math.abs(y * 372 + mo * 31 + d - (date[0] * 372 + date[1] * 31 + date[2])) / 7);
    }
  } else if (ys.length) s -= Math.abs(f.fiscal_year - Math.max(...ys)) * 2;
  else s -= (latest - f.fiscal_year) * 0.5;
  if (form) {
    s += form.has(f.doc_type) ? 3 : 0;
    s += f.doc_type === "Earnings" && form.has("Earnings") ? 0.5 : 0;
  } else if (f.doc_type === "10k") s += 1;
  if (quarter && f.quarter === quarter) s += 1;
  return s;
}
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9&]+/g, " ").trim();
export function mentionedCompanies(q, companies) {
  // A company counts when the question names it or one of its aliases, as in evaluate.py. A ticker in capitals
  // (COST, KO) must appear in capitals, so ordinary words like "costs" don't name a company; full names rank first.
  const ql = " " + norm(q) + " ";
  const out = [];
  for (const c of companies) {
    let best = null;
    [c.name, ...c.aliases].forEach((n, i) => {
      const x = norm(n);
      if (!x) return;
      if (/^[A-Z]{1,5}$/.test(n) && !new RegExp("\\b" + n + "s?\\b").test(q)) return;
      for (const v of [` ${x} `, ` ${x}s `]) {
        const at = ql.indexOf(v);
        if (at >= 0) { const r = [i === 0 ? 0 : 1, at]; if (!best || r[0] < best[0] || (r[0] === best[0] && r[1] < best[1])) best = r; }
      }
    });
    if (best) out.push({ c, best });
  }
  return out.sort((a, b) => a.best[0] - b.best[0] || a.best[1] - b.best[1]).map((x) => x.c);
}

export function routeFilings(q, catalog, n = 2) {
  const named = mentionedCompanies(q, catalog.companies);
  if (!named.length) return { docs: null, company: null };
  const company = named[0].name;
  const filings = catalog.filings.filter((f) => f.company === company);
  const latest = Math.max(...filings.map((f) => f.fiscal_year));
  const ys = yearsIn(q), form = formHint(q), qtr = quarterIn(q), date = dateIn(q);
  const scored = filings.map((f) => ({ f, s: scoreFiling(f, ys, form, qtr, date, latest) }));
  scored.sort((a, b) => b.s - a.s); // stable, like Python's sorted
  return { docs: scored.slice(0, n).map((x) => x.f.doc), company, scored };
}

// ---------- graph steps (evaluate.py: passage_hits + graph_steps) ----------
export async function retrieve(q, catalog, loadFiling, { filings = 2, k = 20, forceDoc = null, sectionBoost = 0.5 } = {}) {
  const t0 = performance.now();
  let { docs, company } = routeFilings(q, catalog, filings);
  let routedBy = "graph";
  if (forceDoc) {
    const f = catalog.filings.find((x) => x.doc === forceDoc);
    company = f.company; docs = [forceDoc]; routedBy = "picked";
  }
  if (!docs) { // no company named: every filing competes on its best passage
    const best = [];
    for (const f of catalog.filings) {
      const ph = passageSearch(await loadFiling(f.doc), q, 1);
      if (ph.length) best.push([ph[0].score, f.doc]);
    }
    best.sort((a, b) => b[0] - a[0] || (b[1] > a[1] ? 1 : -1));
    docs = best.slice(0, filings).map((x) => x[1]);
    routedBy = "search";
  }
  const byDoc = Object.fromEntries(await Promise.all(docs.map(async (d) => [d, await loadFiling(d)])));
  const eq = expand(q);
  let hits = [];
  docs.forEach((d, rank) => {
    const ph = passageSearch(byDoc[d], eq, k);
    const top = ph.length ? Math.max(...ph.map((h) => h.score)) || 1 : 1;
    for (const h of ph) hits.push({ doc: d, page: h.page, score: h.score / top - rank * 0.25, row: h.row, matched: h.matched });
  });
  hits.sort((a, b) => b.score - a.score);
  const why = {};
  const key = (d, p) => d + "#" + p;
  const secs = docs.length ? sectionsFor(q) : [];
  const meta = catalog.filings.find((f) => f.doc === docs[0]);
  if (secs.length) {
    const spans = meta.sections || {};
    const inside = {};
    secs.forEach((s, i) => { for (const p of spans[s] || []) { if (!(p in inside)) inside[p] = sectionBoost * (1 - 0.1 * i); if (!(key(docs[0], p) in why)) why[key(docs[0], p)] = s; } });
    hits = hits.map((h) => ({ ...h, score: h.score + (h.doc === docs[0] ? inside[h.page] || 0 : 0) }));
    const have = new Set(hits.map((h) => key(h.doc, h.page)));
    for (const s of secs.slice(0, 2)) {
      const sp = spans[s];
      if (sp && sp.length && !have.has(key(docs[0], sp[0]))) hits.push({ doc: docs[0], page: sp[0], score: inside[sp[0]] + 0.2, opened: s });
    }
    hits.sort((a, b) => b.score - a.score);
  }
  const firstPass = [];
  for (const h of hits) if (!firstPass.includes(key(h.doc, h.page))) firstPass.push(key(h.doc, h.page));
  const kinds = statementsFor(q);
  let st = [];
  if (docs.length && kinds.length) {
    const order = Object.fromEntries(firstPass.map((x, i) => [x, i]));
    const stmts = meta.statements || {};
    for (const kd of kinds) {
      const s = stmts[kd];
      if (!s) continue;
      const prim = new Set(s.primary || []);
      const pg = [...s.pages].sort((a, b) => (prim.has(a) ? 0 : 1) - (prim.has(b) ? 0 : 1) || (order[key(docs[0], a)] ?? 10000 + a) - (order[key(docs[0], b)] ?? 10000 + b)).slice(0, 2);
      for (const p of pg) if (!st.some((x) => x.page === p)) st.push({ doc: docs[0], page: p, statement: kd });
    }
    for (const s of st) why[key(s.doc, s.page)] = "statement:" + s.statement;
    hits = secs.length && explains(q) ? [...hits.slice(0, 2), ...st, ...hits.slice(2)] : [...st, ...hits];
  }
  const seen = new Set(), ranked = [];
  for (const h of hits) {
    const kk = key(h.doc, h.page);
    if (seen.has(kk)) continue;
    seen.add(kk);
    ranked.push({ doc: h.doc, page: h.page, why: why[kk] || null, matched: h.matched || [] });
  }
  return { company, docs, routedBy, statements: kinds, sections: secs, ranked, ms: performance.now() - t0, filings: byDoc };
}
