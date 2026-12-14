import { useEffect, useMemo, useState } from "react";
import { LuCheck, LuMinus } from "react-icons/lu";
import { Card, Badge, cx } from "./ui.jsx";
import { loadBenchmark } from "../lib/data.js";

const RESULTS = [
  ["Answer accuracy (same free 7B model)", [["SelfGraph", 0.61], ["Vector RAG, bge-small", 0.35], ["Vector RAG, WordLlama", 0.2], ["BM25", 0.18]], "Gold pages reach 0.67, the ceiling with this model."],
  ["Gold page ranked first", [["SelfGraph", 0.573], ["Vector RAG, bge-small", 0.153], ["BM25", 0.047], ["Vector RAG, WordLlama", 0.04]], "150 questions, one shared corpus of 12,013 pages."],
  ["Gold page in the top 10", [["SelfGraph", 0.78], ["Vector RAG, bge-small", 0.487], ["BM25", 0.14], ["Vector RAG, WordLlama", 0.113]], ""],
];
const TYPES = { "metrics-generated": "metrics", "domain-relevant": "domain", "novel-generated": "novel" };
const short = (id) => id.replace(/_/g, " ").replace("#p", " p.").replace(/ p\.(\d+)$/, (_, n) => " p." + (+n + 1));

function Bars({ rows }) {
  return (
    <div className="space-y-2.5">
      {rows.map(([name, v], i) => (
        <div key={name} className="grid grid-cols-[150px_1fr_44px] items-center gap-3 text-sm">
          <span className={cx(i === 0 ? "font-medium text-zinc-900" : "text-zinc-600")}>{name}</span>
          <div className="h-2.5 rounded-full bg-zinc-100"><div className={cx("h-2.5 rounded-full", i === 0 ? "bg-blue-600" : "bg-zinc-400")} style={{ width: `${v * 100}%` }} /></div>
          <span className="text-right font-mono text-xs">{v.toFixed(2)}</span>
        </div>
      ))}
    </div>
  );
}

function Hits({ title, list, gold }) {
  return (
    <div>
      <div className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500">{title}</div>
      <ol className="space-y-1.5">
        {list.map((h, i) => (
          <li key={h.id} className="flex items-center gap-2 text-sm">
            <span className="w-4 font-mono text-xs text-zinc-400">{i + 1}</span>
            {h.gold ? <LuCheck className="h-4 w-4 text-blue-600" /> : <LuMinus className="h-4 w-4 text-zinc-300" />}
            <span className={cx("truncate", h.gold ? "font-medium" : "text-zinc-600")}>{short(h.id)}</span>
            {h.tag && <Badge className="ml-auto shrink-0">{h.tag}</Badge>}
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function Benchmark() {
  const [qs, setQs] = useState([]);
  const [sel, setSel] = useState(0);
  const [filter, setFilter] = useState("all");
  useEffect(() => { loadBenchmark().then(setQs); }, []);
  const shown = useMemo(() => qs.map((q, i) => ({ q, i })).filter(({ q }) => filter === "all" || TYPES[q.type] === filter), [qs, filter]);
  const q = qs[sel];
  return (
    <section id="benchmark" className="mx-auto max-w-6xl px-5 py-12">
      <h2 className="font-display text-3xl font-semibold tracking-tight">The benchmark</h2>
      <p className="mt-2 max-w-3xl text-zinc-600">
        FinanceBench, open set: 150 real analyst questions over 84 SEC filings, each with gold evidence pages. Every system searches
        the same corpus and none is told which filing to look in. Every system answers with the same free model.
      </p>
      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        {RESULTS.map(([t, rows, note]) => (
          <Card key={t} className="p-5">
            <div className="mb-4 font-medium">{t}</div>
            <Bars rows={rows} />
            {note && <p className="mt-4 text-xs text-zinc-500">{note}</p>}
          </Card>
        ))}
      </div>

      <Card className="mt-6 grid lg:grid-cols-[360px_1fr]">
        <div className="border-b border-zinc-100 lg:border-b-0 lg:border-r">
          <div className="flex gap-1 p-3">
            {["all", "metrics", "domain", "novel"].map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={cx("rounded-lg px-3 py-1 text-sm capitalize", filter === f ? "bg-zinc-900 text-white" : "text-zinc-600 hover:bg-zinc-100")}>{f}</button>
            ))}
          </div>
          <div className="max-h-[520px] overflow-auto px-2 pb-2">
            {shown.map(({ q, i }) => (
              <button key={q.id} onClick={() => setSel(i)} className={cx("block w-full rounded-lg px-3 py-2 text-left text-sm", i === sel ? "bg-blue-50 text-zinc-900" : "text-zinc-600 hover:bg-zinc-50")}>
                <span className="line-clamp-2">{q.q}</span>
              </button>
            ))}
          </div>
        </div>
        {q && (
          <div className="p-6">
            <div className="flex flex-wrap gap-2"><Badge>{q.company}</Badge><Badge>{TYPES[q.type]}</Badge><Badge tone="blue">gold: {short(q.gold[0] || q.doc)}</Badge></div>
            <p className="mt-3 text-[15px] leading-relaxed">{q.q}</p>
            <p className="mt-3 rounded-xl bg-zinc-50 p-3 text-sm"><span className="text-zinc-500">Gold answer: </span>{q.a}</p>
            <p className="mt-4 text-sm text-zinc-600">Graph routed to <span className="font-medium text-zinc-900">{short(q.routed[0])}</span>{q.needs.length ? <>, needs {q.needs.join(", ")}</> : null}{q.sections.length ? <>, sections: {q.sections.join(", ")}</> : null}.</p>
            <div className="mt-5 grid gap-6 sm:grid-cols-2">
              <Hits title="SelfGraph, top 5" list={q.sg} />
              <Hits title="Vector RAG (WordLlama), top 5" list={q.vec} />
            </div>
            <p className="mt-5 text-xs text-zinc-500">From the Python benchmark run (results/ in the repo). A check mark is a gold evidence page.</p>
          </div>
        )}
      </Card>
    </section>
  );
}
