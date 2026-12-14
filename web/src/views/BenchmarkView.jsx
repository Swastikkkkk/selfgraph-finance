import { useEffect, useMemo, useState } from "react";
import { LuCheck, LuMinus } from "react-icons/lu";
import CountUp from "../components/reactbits/CountUp.jsx";
import AnimatedContent from "../components/reactbits/AnimatedContent.jsx";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table.jsx";
import { Tabs, TabsList, TabsTrigger } from "../components/ui/tabs.jsx";
import { ScrollArea } from "../components/ui/scroll-area.jsx";
import { Badge } from "../components/ui/badge.jsx";
import { cn } from "../lib/utils.js";

// From README.md results tables (python run, `make eval`; bge-small rows from the Kaggle run).
const SYSTEMS = [
  { name: "SelfGraph", note: "graph walk, no model", ans: 0.607, d1: 0.9, p1: 0.573, p5: 0.747, p10: 0.78, mrr: 0.654, main: true },
  { name: "Vector RAG, bge-small + reranker", note: "GPU", ans: null, d1: 0.707, p1: 0.253, p5: 0.507, p10: 0.573, mrr: 0.364 },
  { name: "Vector RAG, bge-small", note: "GPU", ans: 0.353, d1: 0.453, p1: 0.153, p5: 0.373, p10: 0.487, mrr: 0.251 },
  { name: "BM25", note: "", ans: 0.18, d1: 0.273, p1: 0.047, p5: 0.113, p10: 0.14, mrr: 0.077 },
  { name: "Vector RAG, WordLlama", note: "CPU", ans: 0.2, d1: 0.207, p1: 0.04, p5: 0.073, p10: 0.113, mrr: 0.059 },
];
const COLS = [["ans", "Answer acc."], ["d1", "Right filing first"], ["p1", "Page@1"], ["p5", "Page@5"], ["p10", "Page@10"], ["mrr", "MRR"]];
const TYPES = { "metrics-generated": "Metrics", "domain-relevant": "Domain", "novel-generated": "Novel" };
const short = (id) => id.replace(/_/g, " ").replace(/#p(\d+)$/, (_, n) => " p." + (+n + 1));

function Cell({ v, main }) {
  if (v == null) return <span className="text-zinc-600">–</span>;
  return (
    <div className="flex items-center gap-2.5">
      <span className={cn("w-9 font-mono text-xs tabular-nums", main ? "text-zinc-50" : "text-zinc-400")}>{v.toFixed(2)}</span>
      <div className="hidden h-1 w-16 rounded-full bg-white/[0.06] xl:block"><div className={cn("h-1 rounded-full", main ? "bg-[#0a84ff]" : "bg-zinc-600")} style={{ width: `${v * 100}%` }} /></div>
    </div>
  );
}

function Hits({ title, list }) {
  return (
    <div>
      <div className="mb-2 text-2xs font-medium uppercase tracking-wider text-zinc-500">{title}</div>
      <ol className="space-y-1">
        {list.map((h, i) => (
          <li key={h.id} className="flex items-center gap-2 text-xs">
            <span className="w-4 font-mono text-2xs text-zinc-600">{i + 1}</span>
            {h.gold ? <LuCheck className="h-3.5 w-3.5 text-[#0a84ff]" /> : <LuMinus className="h-3.5 w-3.5 text-zinc-700" />}
            <span className={cn("truncate", h.gold ? "text-zinc-100" : "text-zinc-500")}>{short(h.id)}</span>
            {h.tag && <Badge variant="outline" className="ml-auto shrink-0">{h.tag}</Badge>}
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function BenchmarkView({ bench }) {
  const [filter, setFilter] = useState("all");
  const [sel, setSel] = useState(0);
  const shown = useMemo(() => bench.map((q, i) => ({ q, i })).filter(({ q }) => filter === "all" || TYPES[q.type] === filter), [bench, filter]);
  useEffect(() => { if (shown.length && !shown.some((s) => s.i === sel)) setSel(shown[0].i); }, [shown]);
  const q = bench[sel];
  const kpis = [
    ["Answers right", 61, 35, "same free 7B model reads each system's top 5 pages; gold pages give 67"],
    ["Gold page ranked first", 57, 15, "150 questions, one shared corpus of 12,013 pages"],
    ["Right filing ranked first", 90, 45, "no system is told which of the 84 filings to search"],
  ];
  return (
    <ScrollArea className="h-full">
      <div className="mx-auto max-w-6xl px-5 pb-16 pt-8 sm:px-8">
        <div className="text-2xs font-medium uppercase tracking-wider text-zinc-500">FinanceBench, open set</div>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-50">150 analyst questions over 84 SEC filings</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-zinc-400">Every system searches the same corpus and none is told which filing to look in. Answers are written by the same free model and marked against FinanceBench's gold answers. Rerun all of it with <code className="rounded bg-white/[0.06] px-1 font-mono text-xs text-zinc-300">make eval</code>.</p>

        <AnimatedContent selector="[data-kpi]" stagger={0.08} className="mt-8 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3">
          {kpis.map(([t, a, b, note]) => (
            <div data-kpi key={t} className="bg-canvas p-5">
              <div className="text-xs text-zinc-400">{t}</div>
              <div className="mt-2 flex items-baseline gap-3">
                <CountUp to={a} suffix="%" duration={1.4} className="text-4xl font-semibold tracking-tight text-zinc-50 tabular-nums" />
                <span className="text-sm text-zinc-500">vs <span className="tabular-nums text-zinc-300">{b}%</span> bge-small RAG</span>
              </div>
              <div className="mt-2 text-2xs leading-relaxed text-zinc-500">{note}</div>
            </div>
          ))}
        </AnimatedContent>

        <div className="mt-8 rounded-xl border border-line">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">System</TableHead>
                {COLS.map(([k, l]) => <TableHead key={k}>{l}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {SYSTEMS.map((s) => (
                <TableRow key={s.name} className={s.main ? "bg-accent-soft/40 hover:bg-accent-soft/40" : undefined}>
                  <TableCell className="pl-4">
                    <div className={cn("text-xs", s.main ? "font-medium text-zinc-50" : "text-zinc-300")}>{s.name}</div>
                    {s.note && <div className="text-2xs text-zinc-500">{s.note}</div>}
                  </TableCell>
                  {COLS.map(([k]) => <TableCell key={k}><Cell v={s[k]} main={s.main} /></TableCell>)}
                </TableRow>
              ))}
            </TableBody>
            <TableCaption className="px-4 pb-3">Page@k: a gold evidence page is in the top k. bge-small and the reranker (bge-reranker-v2-m3) ran on a free Kaggle GPU; SelfGraph needs neither. Full tables, ablations and the HydraDB run are in the README.</TableCaption>
          </Table>
        </div>

        <div className="mt-10 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-zinc-50">Every question, side by side</h2>
            <p className="mt-1 text-xs text-zinc-500">Top 5 pages from the Python run. A check is a gold evidence page.</p>
          </div>
          <Tabs value={filter} onValueChange={setFilter}>
            <TabsList>
              {["all", "Metrics", "Domain", "Novel"].map((f) => <TabsTrigger key={f} value={f}>{f === "all" ? "All 150" : f}</TabsTrigger>)}
            </TabsList>
          </Tabs>
        </div>
        <div className="mt-4 grid overflow-hidden rounded-xl border border-line lg:grid-cols-[340px_1fr]">
          <ScrollArea className="h-[300px] border-b border-line lg:h-[540px] lg:border-b-0 lg:border-r">
            <div className="p-1.5">
              {shown.map(({ q, i }) => (
                <button key={q.id} onClick={() => setSel(i)} className={cn("block w-full rounded-md px-3 py-2 text-left text-xs leading-relaxed", i === sel ? "bg-white/[0.06] text-zinc-100" : "text-zinc-400 hover:bg-white/[0.03]")}>
                  <span className="line-clamp-2">{q.q}</span>
                </button>
              ))}
            </div>
          </ScrollArea>
          {q && (
            <div className="p-6">
              <div className="flex flex-wrap gap-1.5"><Badge>{q.company}</Badge><Badge variant="outline">{TYPES[q.type]}</Badge></div>
              <p className="mt-3 text-sm leading-relaxed text-zinc-100">{q.q}</p>
              <div className="mt-3 rounded-md border border-line p-3 text-xs leading-relaxed text-zinc-300"><span className="text-zinc-500">Gold answer · </span>{q.a}</div>
              <p className="mt-4 text-xs text-zinc-400">Graph routed to <span className="text-zinc-100">{short(q.routed[0])}</span>{q.needs.length ? <>, needs the {q.needs.join(", ")}</> : null}{q.sections.length ? <>, sections {q.sections.join(", ")}</> : null}.</p>
              <div className="mt-5 grid gap-6 sm:grid-cols-2">
                <Hits title="SelfGraph" list={q.sg} />
                <Hits title="Vector RAG, WordLlama" list={q.vec} />
              </div>
            </div>
          )}
        </div>
      </div>
    </ScrollArea>
  );
}
