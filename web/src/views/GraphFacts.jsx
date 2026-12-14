// "From the graph": the line items the question asks about, read as facts from the company's versioned graph,
// with ratios defined from two facts. Says plainly when the graph has no fact for the year asked.
import { useEffect, useState } from "react";
import { LuBadgeCheck, LuHistory, LuArrowUpRight, LuSigma } from "react-icons/lu";
import { loadProductIndex, loadProduct } from "../lib/data.js";
import { askedMetrics, current, DERIVED, LABEL } from "../lib/facts.js";
import { fmt } from "./ChangesView.jsx";

const exact = (m) => `$${m.toLocaleString("en-US", { maximumFractionDigits: 1 })}M`;
const HEADLINE = ["revenue", "operating_income", "net_income", "operating_cash_flow"];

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
  const keys = asked.length ? asked : HEADLINE;

  const cite = (h) => {
    const s = h.stated_in.find((x) => res.filings[x.doc]) || h.stated_in.at(-1);
    return { ...s, loaded: !!res.filings[s.doc], name: catalog?.filings.find((f) => f.doc === s.doc)?.name || s.doc };
  };
  const rows = keys.map((k) => {
    if (DERIVED[k]) {
      const d = DERIVED[k], [a, b] = d.of.map((x) => current(data, x, fy));
      if (!a || !b) return { k, label: d.label, missing: true };
      const v = d.calc(a.usd_m, b.usd_m);
      return { k, label: d.label, value: d.money ? fmt(v) : `${v.toFixed(1)}%`, how: `${d.how}: ${exact(a.usd_m)} and ${exact(b.usd_m)}`, cite: cite(a), derived: true };
    }
    const h = current(data, k, fy), f = data.figures[k]?.[fy];
    if (!h) return { k, label: LABEL[k], missing: true };
    const prev = current(data, k, fy - 1);
    const pct = prev && prev.usd_m ? ((h.usd_m - prev.usd_m) / Math.abs(prev.usd_m)) * 100 : null;
    return { k, label: LABEL[k], value: fmt(h.usd_m), exact: exact(h.usd_m), pct, cite: cite(h), certified: f.certified, restated: f.restated };
  });
  if (!asked.length && rows.every((r) => r.missing)) return null;

  return (
    <section className="mt-7 border-t border-line pt-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-2xs font-medium uppercase tracking-wider text-zinc-500">From the graph · FY{fy}</h2>
        <a href="#/changes" onClick={() => sessionStorage.setItem("sgf-company", data.slug)} className="inline-flex items-center gap-1 text-2xs text-zinc-500 hover:text-zinc-200">What changed at {data.company} <LuArrowUpRight className="h-3 w-3" /></a>
      </div>
      <div className={`grid gap-px overflow-hidden rounded-lg border border-line bg-line ${rows.length > 1 ? "sm:grid-cols-2" : ""}`}>
        {rows.map((r) => (
          <div key={r.k} className="bg-canvas px-4 py-3">
            <div className="flex items-center gap-1.5 text-2xs text-zinc-500">
              {r.derived && <LuSigma className="h-3 w-3" />}{r.label}
              {r.certified && <LuBadgeCheck className="h-3 w-3 text-accent" title="Two reports state the same number" />}
              {r.restated && <LuHistory className="h-3 w-3 text-accent" title="Restated in a later report" />}
            </div>
            {r.missing ? (
              <div className="mt-1 text-xs text-zinc-500">No fact for FY{fy} in the graph. The cited pages below may still have it.</div>
            ) : (
              <>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="text-lg font-semibold tabular-nums text-zinc-50">{r.value}</span>
                  {r.pct != null && <span className="text-2xs tabular-nums text-zinc-500">{r.pct >= 0 ? "+" : "−"}{Math.abs(r.pct).toFixed(1)}% on FY{fy - 1}</span>}
                </div>
                {r.how && <div className="mt-0.5 text-2xs text-zinc-500">{r.how}</div>}
                <button disabled={!r.cite.loaded} onClick={() => onSelect({ doc: r.cite.doc, page: r.cite.page })}
                  className="mt-1.5 font-mono text-[10.5px] text-zinc-400 enabled:hover:text-[#5aaeff] disabled:cursor-default">
                  {r.cite.name} p.{r.cite.page + 1}
                </button>
              </>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
