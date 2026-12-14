// Graph facts for a question: which line items it asks about, read from the versioned company graph,
// plus derived ratios defined from two facts. Also the citation check for a model's answer.
export const METRIC_WORDS = [
  ["free_cash_flow", /free cash flow|\bfcf\b/],
  ["operating_margin", /operating (profit )?margin/],
  ["gross_margin", /gross (profit )?margin/],
  ["net_margin", /net (profit |income )?margin|profit margin/],
  ["operating_cash_flow", /(operating|operations) cash flow|cash (flow )?from operat|cash provided by operat/],
  ["capex", /capex|capital expenditure|purchases? of (property|pp&e)|capital spending/],
  ["dividends", /dividend/],
  ["gross_profit", /gross profit/],
  ["operating_income", /operating (income|profit)|income from operations|\bebit\b/],
  ["net_income", /net (income|earnings|profit)|\bearnings\b/],
  ["revenue", /revenue|net sales|\bsales\b|top line|turnover/],
  ["total_assets", /total assets|\bassets\b/],
  ["total_liabilities", /liabilities/],
  ["equity", /equity|book value/],
  ["cash", /\bcash\b/],
];
export const DERIVED = {
  free_cash_flow: { label: "Free cash flow", of: ["operating_cash_flow", "capex"], calc: (a, b) => a - b, op: "−", how: "operating cash flow minus capital expenditure", money: true },
  operating_margin: { label: "Operating margin", of: ["operating_income", "revenue"], calc: (a, b) => (a / b) * 100, op: "÷", how: "operating income divided by revenue" },
  gross_margin: { label: "Gross margin", of: ["gross_profit", "revenue"], calc: (a, b) => (a / b) * 100, op: "÷", how: "gross profit divided by revenue" },
  net_margin: { label: "Net margin", of: ["net_income", "revenue"], calc: (a, b) => (a / b) * 100, op: "÷", how: "net income divided by revenue" },
};
export const LABEL = { revenue: "Revenue", gross_profit: "Gross profit", operating_income: "Operating income", net_income: "Net income", operating_cash_flow: "Operating cash flow", capex: "Capital expenditure", dividends: "Dividends paid", cash: "Cash and equivalents", total_assets: "Total assets", total_liabilities: "Total liabilities", equity: "Shareholders' equity" };

export function askedMetrics(q) {
  const low = q.toLowerCase(), out = [];
  for (const [k, re] of METRIC_WORDS) {
    if (!re.test(low)) continue;
    if (k === "cash" && /cash flow|free cash/.test(low)) continue;
    if (k === "net_income" && out.includes("net_margin")) continue;
    if (k === "revenue" && out.some((x) => DERIVED[x]?.of.includes("revenue"))) continue;
    if (k === "operating_income" && out.includes("operating_margin")) continue;
    if (k === "gross_profit" && out.includes("gross_margin")) continue;
    if (k === "operating_cash_flow" && out.includes("free_cash_flow")) continue;
    out.push(k);
  }
  return out.slice(0, 3);
}

export const current = (data, k, y) => data?.figures[k]?.[y]?.history.find((h) => h.current) || null;

// Numbers a model wrote, and whether each appears on the pages it was given.
const norm = (s) => s.replace(/[$,\s]/g, "");
export function checkCitations(answer, pages) {
  const found = [], missing = [];
  const hay = pages.map((p) => ({ ...p, digits: " " + p.text.replace(/,(?=\d{3})/g, "") + " " }));
  const seen = new Set();
  for (const m of answer.matchAll(/\$?\d{1,3}(?:,\d{3})+(?:\.\d+)?|\$?\d+\.\d+|\$?\d{3,}/g)) {
    const raw = m[0], n = norm(raw);
    if (seen.has(n) || /^(19|20)\d\d$/.test(n)) continue;
    seen.add(n);
    const re = new RegExp(`(?<![\\d.])${n.replace(".", "\\.")}(?![\\d])`);
    const hit = hay.find((p) => re.test(p.digits));
    (hit ? found : missing).push({ raw, doc: hit?.doc, page: hit?.page });
  }
  const cites = [...answer.matchAll(/\[p\.?\s*(\d+)\]/gi)].map((m) => +m[1] - 1);
  const pageSet = new Set(pages.map((p) => p.page));
  const badCites = [...new Set(cites.filter((c) => !pageSet.has(c)))];
  return { found, missing, cites: cites.length, badCites };
}
