// What changed between a company's annual reports, read from the versioned SelfGraph graph:
// every figure is a fact with its page as evidence, a restated number supersedes the old one (which stays in
// history), figures two reports agree on are certified, and the risk register is diffed report by report.
import { useEffect, useMemo, useState } from "react";
import { LuBadgeCheck, LuHistory, LuPlus, LuMinus, LuSearch, LuArrowUpRight, LuArrowDownRight, LuArrowRight, LuFileText, LuTable } from "react-icons/lu";
import { Input } from "../components/ui/input.jsx";
import { Info, More } from "../components/ui/more.jsx";
import CountUp from "../components/reactbits/CountUp.jsx";
import { ScrollArea } from "../components/ui/scroll-area.jsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip.jsx";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../components/ui/dialog.jsx";
import AnimatedContent from "../components/reactbits/AnimatedContent.jsx";
import PageViewer from "./PageViewer.jsx";
import { loadProductIndex, loadProduct } from "../lib/data.js";
import AddCompany from "./AddCompany.jsx";
import { cn } from "../lib/utils.js";

const ORDER = ["revenue", "gross_profit", "operating_income", "net_income", "operating_cash_flow", "capex", "dividends", "cash", "total_assets", "total_liabilities", "equity"];
const LABEL = { revenue: "Revenue", gross_profit: "Gross profit", operating_income: "Operating income", net_income: "Net income", operating_cash_flow: "Operating cash flow", capex: "Capital expenditure", dividends: "Dividends paid", cash: "Cash and equivalents", total_assets: "Total assets", total_liabilities: "Total liabilities", equity: "Shareholders' equity" };

export const fmt = (m) => {
  if (m == null) return "";
  const a = Math.abs(m);
  if (a >= 1000) return `$${(m / 1000).toFixed(a >= 100000 ? 0 : 1)}B`;
  return `$${a >= 100 ? Math.round(m) : m.toFixed(1)}M`;
};
const exact = (m) => `$${m.toLocaleString("en-US", { maximumFractionDigits: 1 })}M`;
const docYear = (filings, doc) => filings.find((f) => f.doc === doc);

function Spark({ values }) {
  const v = values.filter((x) => x != null);
  if (v.length < 2) return <span className="text-2xs text-zinc-600">one year</span>;
  const lo = Math.min(...v), hi = Math.max(...v), w = 64, h = 18;
  const pts = values.map((x, i) => (x == null ? null : [(i / (values.length - 1)) * w, h - 2 - ((x - lo) / (hi - lo || 1)) * (h - 4)])).filter(Boolean);
  return (
    <svg width={w} height={h} className="overflow-visible">
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="currentColor" strokeWidth="1.25" className="text-zinc-400" />
      <circle cx={pts.at(-1)[0]} cy={pts.at(-1)[1]} r="2" className="fill-accent" />
    </svg>
  );
}

function Companies({ index, live, slug, onPick, onAdded }) {
  const [q, setQ] = useState("");
  const list = [...live, ...(index || [])].filter((c) => c.company.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-line p-3">
        <div className="relative">
          <LuSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter companies" className="h-8 pl-8 text-xs" />
        </div>
        <AddCompany onAdded={onAdded} />
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="p-2">
          {list.map((c) => (
            <button key={c.slug} onClick={() => onPick(c.slug)}
              className={cn("flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors",
                c.slug === slug ? "bg-white/[0.07] text-zinc-50" : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200")}>
              <span className="min-w-0 flex-1 truncate">{c.company}</span>
              {c.restated > 0 && <LuHistory className="h-3 w-3 text-accent" title="has corrected numbers" />}
              <span className="tabular-nums text-2xs text-zinc-500">{c.live ? "live · " : ""}{c.filings} {c.filings === 1 ? "report" : "reports"}</span>
            </button>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

export default function ChangesView({ catalog }) {
  const [index, setIndex] = useState(null);
  const [slug, setSlug] = useState(null);
  const [data, setData] = useState(null);
  const [at, setAt] = useState(null);
  const [live, setLive] = useState([]);
  const [wide, setWide] = useState(() => window.matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const on = () => setWide(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => { loadProductIndex().then((ix) => { setIndex(ix); const want = sessionStorage.getItem("sgf-company"); sessionStorage.removeItem("sgf-company");
    setSlug((s) => want || s || (ix.find((c) => c.restated) || ix[0]).slug); }); }, []);
  useEffect(() => {
    if (!slug) return;
    setAt(null);
    const l = live.find((x) => x.slug === slug);
    if (l) { setData(l.data); return; }
    setData(null);
    loadProduct(slug).then(setData);
  }, [slug]);
  const added = (j) => {
    const p = j.product, s = "live-" + (j.source.ticker || p.company).toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const f = Object.values(p.figures).flatMap((v) => Object.values(v));
    const row = { company: p.company, slug: s, filings: p.filings.length, live: j.source.kind, restated: f.filter((x) => x.restated).length, data: p };
    setLive((ls) => [row, ...ls.filter((x) => x.slug !== s)]);
    setData(p); setSlug(s);
  };

  const years = useMemo(() => {
    if (!data) return [];
    const ys = new Set();
    Object.values(data.figures).forEach((v) => Object.keys(v).forEach((y) => ys.add(+y)));
    return [...ys].sort((a, b) => a - b).slice(-6);
  }, [data]);

  const restated = useMemo(() => !data ? [] : ORDER.flatMap((k) => Object.entries(data.figures[k] || {}).filter(([, f]) => f.restated).map(([y, f]) => ({ k, y, f }))), [data]);
  const stats = useMemo(() => {
    if (!data) return null;
    const all = Object.values(data.figures).flatMap((v) => Object.values(v));
    return { figures: all.length, certified: all.filter((f) => f.certified).length, restated: all.filter((f) => f.restated).length };
  }, [data]);

  const open = (doc, page, mark, tag, value) => setAt({ doc, page, mark, tag, value, name: data?.filings.find((f) => f.doc === doc)?.name });
  const viewer = <PageViewer at={at} catalog={catalog} onSelect={setAt} onClose={() => setAt(null)} />;

  return (
    <div className={cn("grid h-full min-h-0", at ? "lg:grid-cols-[220px_minmax(0,1fr)_minmax(380px,40%)]" : "lg:grid-cols-[220px_minmax(0,1fr)]")}>
      <aside className="hidden min-h-0 border-r border-line lg:block"><Companies index={index} live={live} slug={slug} onPick={setSlug} onAdded={added} /></aside>
      <ScrollArea className="min-h-0">
        <div className="mx-auto max-w-[960px] px-5 py-8 sm:px-8">
          <select value={slug || ""} onChange={(e) => setSlug(e.target.value)} className="mb-5 w-full rounded-md border border-line bg-panel px-3 py-2 text-sm text-zinc-200 lg:hidden">
            {[...live, ...(index || [])].map((c) => <option key={c.slug} value={c.slug}>{c.company}</option>)}
          </select>
          <div className="mb-5 lg:hidden"><AddCompany onAdded={added} /></div>
          {!data ? <div className="text-sm text-zinc-500">Loading the graph</div> : (
            <AnimatedContent key={slug} selector="[data-reveal]" stagger={0.06}>
              <header data-reveal>
                <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">{data.company}</h1>
                <div className="mt-1 text-xs text-zinc-500">FY{data.filings[0].fiscal_year}{data.filings.length > 1 ? `–${data.filings.at(-1).fiscal_year}` : ""}</div>
                <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { n: data.filings.length, l: data.filings.length === 1 ? "report" : "reports", i: LuFileText, tip: "Annual reports (10-Ks) read into the graph." },
                    { n: stats.figures, l: "numbers", i: LuTable, tip: "Each one links to its page. Read by a table parser, not an AI model, so a row can be missed." },
                    { n: stats.certified, l: "double-checked", i: LuBadgeCheck, tip: "Two reports give the same number for the same year." },
                    { n: stats.restated, l: "corrected", i: LuHistory, tip: "A later report changed the number. Both are kept." },
                  ].map((t) => (
                    <div key={t.l} className="rounded-xl border border-line bg-panel px-4 py-3">
                      <div className="flex items-center justify-between text-zinc-500"><t.i className="h-3.5 w-3.5" /><Info>{t.tip}</Info></div>
                      <div className="mt-2 text-2xl font-semibold tabular-nums text-zinc-50"><CountUp to={t.n} duration={1} /></div>
                      <div className="text-2xs text-zinc-500">{t.l}</div>
                    </div>
                  ))}
                </div>
              </header>

              {restated.length > 0 && (
                <section data-reveal className="mt-8">
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-sm font-medium text-zinc-100">Corrected numbers</h2>
                    <Info>A later report gave a different number for the same year. The new one is current, the old one stays in history.</Info>
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    {restated.map(({ k, y, f }) => {
                      const old = f.history.find((h) => !h.current), cur = f.history.find((h) => h.current);
                      if (!old || !cur) return null;
                      const d = cur.usd_m - old.usd_m;
                      const nm = (h) => docYear(data.filings, h.stated_in[0].doc)?.name || h.stated_in[0].doc;
                      return (
                        <div key={k + y} className="rounded-xl border border-line bg-panel p-4">
                          <div className="flex items-center justify-between">
                            <div className="text-xs text-zinc-300">{LABEL[k]} · FY{y}</div>
                            <span className="rounded-md border border-line px-1.5 py-0.5 text-2xs tabular-nums text-zinc-300">{d > 0 ? "+" : "−"}{exact(Math.abs(d))}</span>
                          </div>
                          <div className="mt-3 flex items-center gap-3">
                            <Tooltip><TooltipTrigger asChild>
                              <button onClick={() => open(old.stated_in[0].doc, old.stated_in[0].page, LABEL[k], "Retired", old.usd_m)} className="text-lg tabular-nums text-zinc-500 line-through hover:text-zinc-300">{exact(old.usd_m)}</button>
                            </TooltipTrigger><TooltipContent>{nm(old)}, p.{old.stated_in[0].page + 1}</TooltipContent></Tooltip>
                            <LuArrowRight className="h-4 w-4 text-accent" />
                            <Tooltip><TooltipTrigger asChild>
                              <button onClick={() => open(cur.stated_in[0].doc, cur.stated_in[0].page, LABEL[k], "Current", cur.usd_m)} className="text-lg font-semibold tabular-nums text-zinc-50 hover:text-white">{exact(cur.usd_m)}</button>
                            </TooltipTrigger><TooltipContent>{nm(cur)}, p.{cur.stated_in[0].page + 1}</TooltipContent></Tooltip>
                          </div>
                          <div className="mt-1 text-2xs text-zinc-500">{nm(old)} → {nm(cur)}</div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              <section data-reveal className="mt-8">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-medium text-zinc-100">Key numbers by year</h2>
                  <Info>From the income statement, balance sheet and cash flow statement. Click a number to open its page.</Info>
                </div>
                <div className="mt-3 overflow-x-auto rounded-lg border border-line bg-panel">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-line text-2xs text-zinc-500">
                        <th className="px-4 py-2.5 text-left font-normal">Line item</th>
                        {years.map((y) => <th key={y} className="px-3 py-2.5 text-right font-normal tabular-nums">FY{y}</th>)}
                        <th className="px-3 py-2.5 text-right font-normal">Change</th>
                        <th className="px-4 py-2.5 text-right font-normal">Trend</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ORDER.filter((k) => data.figures[k]).map((k) => {
                        const row = data.figures[k];
                        const cur = (y) => row[y]?.history.find((h) => h.current);
                        const vals = years.map((y) => cur(y)?.usd_m ?? null);
                        const known = years.filter((y) => cur(y));
                        const [a, b] = known.slice(-2).map((y) => cur(y).usd_m);
                        const adj = known.length >= 2 && known.at(-1) - known.at(-2) === 1;
                        const pct = adj && a ? ((b - a) / Math.abs(a)) * 100 : null;
                        return (
                          <tr key={k} className="border-b border-line last:border-0">
                            <td className="whitespace-nowrap px-4 py-2 text-zinc-300">{LABEL[k]}</td>
                            {years.map((y) => {
                              const f = row[y], h = cur(y);
                              if (!h) return <td key={y} className="px-3 py-2 text-right text-zinc-700">·</td>;
                              const src = h.stated_in.at(-1);
                              return (
                                <td key={y} className="px-1 py-1 text-right">
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <button onClick={() => open(src.doc, src.page, LABEL[k], `FY${y}`, h.usd_m)}
                                        className="inline-flex items-center gap-1 rounded px-2 py-1 tabular-nums text-zinc-100 hover:bg-white/[0.06]">
                                        {f.restated && <LuHistory className="h-3 w-3 text-accent" />}
                                        {f.certified && <LuBadgeCheck className="h-3 w-3 text-accent" />}
                                        {fmt(h.usd_m)}
                                      </button>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      {exact(h.usd_m)} · stated in {h.stated_in.map((s) => `${docYear(data.filings, s.doc)?.name || s.doc} p.${s.page + 1}`).join(", ")}
                                      {f.certified ? " · certified" : ""}{f.restated ? " · restated" : ""}
                                    </TooltipContent>
                                  </Tooltip>
                                </td>
                              );
                            })}
                            <td className="whitespace-nowrap px-3 py-2 text-right tabular-nums">
                              {pct == null ? <span className="text-zinc-600">·</span> : (
                                <span className="inline-flex items-center gap-0.5 text-zinc-300">
                                  {pct >= 0 ? <LuArrowUpRight className="h-3 w-3 text-accent" /> : <LuArrowDownRight className="h-3 w-3 text-zinc-500" />}
                                  {Math.abs(pct).toFixed(1)}%
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-2 text-right"><Spark values={vals} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              <section data-reveal className="mt-8">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-medium text-zinc-100">Risk factors</h2>
                  <Info>Each new report rewrites its risk section. This shows the risks added and dropped. A risk counts when it is mentioned at least twice.</Info>
                </div>
                {data.risks.length === 0 ? <div className="mt-3 text-xs text-zinc-500">No risk section found.</div> : (
                  <ol className="relative mt-4 ml-2 border-l border-line">
                    {data.risks.map((e, i) => {
                      const name = docYear(data.filings, e.doc)?.name || e.doc;
                      const chip = (t, kind) => {
                        const h = e.hits[t];
                        const prev = data.risks[i - 1];
                        const src = h || prev?.hits[t];
                        const doc = h ? e.doc : prev?.doc;
                        return (
                          <button key={kind + t} onClick={() => src && open(doc, src.page, t, kind === "drop" ? "No longer named" : "Named")}
                            className={cn("inline-flex items-center gap-1 rounded-md border px-2 py-1 text-2xs",
                              kind === "add" ? "border-accent/40 bg-accent-soft text-zinc-100" : kind === "drop" ? "border-line text-zinc-500 line-through" : "border-line text-zinc-400 hover:text-zinc-200")}>
                            {kind === "add" && <LuPlus className="h-3 w-3" />}{kind === "drop" && <LuMinus className="h-3 w-3" />}{t}
                          </button>
                        );
                      };
                      const kept = Object.keys(e.hits).sort();
                      return (
                        <li key={e.doc} className="relative pb-5 pl-5 last:pb-0">
                          <span className={cn("absolute -left-[5px] top-1 h-2.5 w-2.5 rounded-full border-2 border-canvas", i === 0 || e.added.length || e.retired.length ? "bg-accent" : "bg-zinc-600")} />
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-zinc-100">{name}</span>
                            {i === 0 ? <span className="text-2xs text-zinc-500">{kept.length} risks</span> : (<>
                              <span className="inline-flex items-center gap-0.5 text-2xs tabular-nums text-zinc-300"><LuPlus className="h-3 w-3 text-accent" />{e.added.length}</span>
                              <span className="inline-flex items-center gap-0.5 text-2xs tabular-nums text-zinc-500"><LuMinus className="h-3 w-3" />{e.retired.length}</span>
                            </>)}
                          </div>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {i === 0 ? kept.slice(0, 6).map((t) => chip(t, "kept"))
                              : [...e.added.map((t) => chip(t, "add")), ...e.retired.map((t) => chip(t, "drop"))]}
                            {i > 0 && !e.added.length && !e.retired.length && <span className="text-2xs text-zinc-500">No change</span>}
                          </div>
                          {i === 0 && kept.length > 6 && (
                            <More label={`${kept.length - 6} more`} className="mt-2"><div className="flex flex-wrap gap-1.5">{kept.slice(6).map((t) => chip(t, "kept"))}</div></More>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>
            </AnimatedContent>
          )}
        </div>
      </ScrollArea>
      {at && <aside className="hidden min-h-0 border-l border-line lg:block">{viewer}</aside>}
      <Dialog open={!!at && !wide} onOpenChange={(o) => !o && setAt(null)}>
        <DialogContent hideClose className="h-[85vh] max-w-[95vw] p-0 lg:hidden">
          <DialogTitle className="sr-only">Source page</DialogTitle>
          <DialogDescription className="sr-only">The page this fact came from</DialogDescription>
          {viewer}
        </DialogContent>
      </Dialog>
    </div>
  );
}
