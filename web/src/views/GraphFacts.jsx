// "From the graph": the line items the question asks about, read as facts from the company's versioned graph,
// with ratios defined from two facts. Says plainly when the graph has no fact for the year asked.
import { useEffect, useState } from "react";
import { LuBadgeCheck, LuHistory, LuArrowUpRight, LuSigma } from "react-icons/lu";
import { loadProductIndex, loadProduct } from "../lib/data.js";
import { askedMetrics, current, DERIVED, LABEL } from "../lib/facts.js";
import { fmt } from "./ChangesView.jsx";

const exact = (m) => `$${m.toLocaleString("en-US", { maximumFractionDigits: 1 })}M`;
const HEADLINE = ["revenue", "operating_income", "net_income", "operating_cash_flow"];
const BALANCE_Q = /working capital|current assets|current liabilities|current ratio|liquidity|short[- ]term obligations/i;

// Current assets and current liabilities read off the balance sheet page the search found, in $M.
function balanceFromPages(res, fy) {
  for (const h of res.ranked.slice(0, 8)) {
    const t = res.filings[h.doc]?.pages[h.page] || "";
    const a = t.match(/total current assets\s*\$?\s*([\d,]+(?:\.\d+)?)\s*\$?\s*([\d,]+(?:\.\d+)?)?/i);
    const l = t.match(/total current liabilities\s*\$?\s*([\d,]+(?:\.\d+)?)\s*\$?\s*([\d,]+(?:\.\d+)?)?/i);
    if (!a || !l) continue;
    const yrs = t.match(/\b((?:19|20)\d\d)\s+((?:19|20)\d\d)\b/);
    const col = yrs && fy && +yrs[2] === fy && a[2] && l[2] ? 2 : 1;
    const scale = /in thousands/i.test(t) ? 0.001 : /in billions/i.test(t) ? 1000 : 1;
    const num = (m) => parseFloat(m[col].replace(/,/g, "")) * scale;
    const ca = num(a), cl = num(l);
    if (!(ca > 0 && cl > 0)) continue;
    return { ca, cl, doc: h.doc, page: h.page };
  }
  return null;
}

export default function GraphFacts({ res, catalog, onSelect }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    let live = true;
    setData(null);
    if (!res?.company) return;
    loadProductIndex().then((ix) => {
      const c = ix.find((x) => x.company === res.company);
      if (c) loadProduct(c.slug).then((d) => live && setData({ ...d, slug: c.slug }));
    });
    return () => { live = false; };
  }, [res?.company]);
  if (!data || !res) return null;

  const meta = catalog?.filings.find((f) => f.doc === res.docs[0]);
  const yq = res.question.match(/\b(?:fy\s?)?((?:19|20)\d\d)\b/i);
  const fy = yq ? +yq[1] : meta?.fiscal_year;
  const asked = askedMetrics(res.question);
  const bal = BALANCE_Q.test(res.question) ? balanceFromPages(res, fy) : null;
  const keys = bal ? [] : asked.length ? asked : HEADLINE;

  const cite = (h) => {
    const s = h.stated_in.find((x) => res.filings[x.doc]) || h.stated_in.at(-1);
    return { ...s, loaded: !!res.filings[s.doc], name: catalog?.filings.find((f) => f.doc === s.doc)?.name || s.doc };
  };
  const rows = keys.map((k) => {
    if (DERIVED[k]) {
      const d = DERIVED[k], [a, b] = d.of.map((x) => current(data, x, fy));
      if (!a || !b) return { k, label: d.label, missing: true };
      const v = d.calc(a.usd_m, b.usd_m);
      return { k, label: d.label, value: d.money ? fmt(v) : `${v.toFixed(1)}%`, how: `${LABEL[d.of[0]]} ${exact(a.usd_m)}  ${d.op}  ${LABEL[d.of[1]]} ${exact(b.usd_m)}`, cite: cite(a), derived: true };
    }
    const h = current(data, k, fy), f = data.figures[k]?.[fy];
    if (!h) return { k, label: LABEL[k], missing: true };
    const prev = current(data, k, fy - 1);
    const pct = prev && prev.usd_m ? ((h.usd_m - prev.usd_m) / Math.abs(prev.usd_m)) * 100 : null;
    return { k, label: LABEL[k], value: fmt(h.usd_m), exact: exact(h.usd_m), pct, cite: cite(h), certified: f.certified, restated: f.restated };
  });
  if (bal) {
    const name = catalog?.filings.find((f) => f.doc === bal.doc)?.name || bal.doc;
    const wc = bal.ca - bal.cl;
    const c = { doc: bal.doc, page: bal.page, loaded: true, name };
    rows.push(
      { k: "wc", label: "Working capital", value: fmt(wc), how: `Current assets ${exact(bal.ca)}  −  Current liabilities ${exact(bal.cl)}`, cite: c, derived: true, verdict: wc >= 0 ? "Positive" : "Negative" },
      { k: "cr", label: "Current ratio", value: `${(bal.ca / bal.cl).toFixed(2)}x`, how: "Current assets divided by current liabilities", cite: c, derived: true },
    );
  }
  if (!bal && !asked.length && rows.every((r) => r.missing)) return null;
  const title = bal || asked.length ? "The answer" : "Key numbers";

  return (
    <section className="mt-8">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-medium text-zinc-200"><span className="flex h-5 w-5 items-center justify-center rounded-full border border-line text-[10px] tabular-nums text-zinc-400">1</span>{title} <span className="text-2xs font-normal text-zinc-500">FY{fy}</span></h2>
        <a href="#/changes" onClick={() => sessionStorage.setItem("sgf-company", data.slug)} className="inline-flex items-center gap-1 text-2xs text-zinc-500 hover:text-zinc-200">History <LuArrowUpRight className="h-3 w-3" /></a>
      </div>
      <div className={`grid gap-px overflow-hidden rounded-xl border border-line bg-line ${rows.length > 1 ? "sm:grid-cols-2" : ""}`}>
        {rows.map((r) => (
          <div key={r.k} className={`bg-panel ${rows.length === 1 ? "px-5 py-5" : "px-4 py-3"}`}>
            <div className="flex items-center gap-1.5 text-2xs text-zinc-500">
              {r.derived && <LuSigma className="h-3 w-3" />}{r.label}
              {r.certified && <LuBadgeCheck className="h-3 w-3 text-accent" title="Two reports state the same number" />}
              {r.restated && <LuHistory className="h-3 w-3 text-accent" title="Restated in a later report" />}
            </div>
            {r.missing ? (
              <div className="mt-1 text-xs text-zinc-500">Not in the graph for FY{fy}. See the pages below.</div>
            ) : (
              <>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className={`font-semibold tabular-nums tracking-tight text-zinc-50 ${rows.length === 1 ? "text-5xl" : "text-2xl"}`}>{r.value}</span>
                  {r.verdict && <span className="rounded-md bg-white/[0.08] px-1.5 py-0.5 text-2xs font-medium text-zinc-100">{r.verdict}</span>}
                  {r.pct != null && <span className="text-2xs tabular-nums text-zinc-500">{r.pct >= 0 ? "+" : "−"}{Math.abs(r.pct).toFixed(1)}% on FY{fy - 1}</span>}
                </div>
                {r.how && <div className="mt-1.5 text-xs text-zinc-400">{r.how}</div>}
                <button disabled={!r.cite.loaded} onClick={() => onSelect({ doc: r.cite.doc, page: r.cite.page })}
                  className="mt-2 inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-[10.5px] text-zinc-300 enabled:hover:text-[#5aaeff] disabled:cursor-default">
                  {r.cite.name} p.{r.cite.page + 1}
                </button>
              </>
            )}
          </div>
        ))}
      </div>
      {!bal && !asked.length && <p className="mt-2 text-2xs text-zinc-500">The question is not about one of these numbers. The answer is on the pages below.</p>}
    </section>
  );
}
