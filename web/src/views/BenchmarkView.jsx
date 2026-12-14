import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { More, Info } from "../components/ui/more.jsx";
import { LuCheck, LuMinus } from "react-icons/lu";
import CountUp from "../components/reactbits/CountUp.jsx";
import AnimatedContent from "../components/reactbits/AnimatedContent.jsx";
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "../components/ui/table.jsx";
import { Tabs, TabsList, TabsTrigger } from "../components/ui/tabs.jsx";
import { ScrollArea } from "../components/ui/scroll-area.jsx";
import { Badge } from "../components/ui/badge.jsx";
import { cn } from "../lib/utils.js";
import WrongYear from "../components/WrongYear.jsx";

// From README.md results tables (python run, `make eval`; bge-small rows from the Kaggle run).
const SYSTEMS = [
  { name: "SelfGraph", note: "graph walk, no model", ans: 0.607, d1: 0.9, p1: 0.573, p5: 0.747, p10: 0.78, mrr: 0.654, main: true },
  { name: "Vector search, bge-small + reranker", note: "GPU", ans: null, d1: 0.707, p1: 0.253, p5: 0.507, p10: 0.573, mrr: 0.364 },
  { name: "Vector search, bge-small", note: "GPU", ans: 0.353, d1: 0.453, p1: 0.153, p5: 0.373, p10: 0.487, mrr: 0.251 },
  { name: "Keyword search (BM25)", note: "", ans: 0.18, d1: 0.273, p1: 0.047, p5: 0.113, p10: 0.14, mrr: 0.077 },
  { name: "Vector search, WordLlama", note: "CPU", ans: 0.2, d1: 0.207, p1: 0.04, p5: 0.073, p10: 0.113, mrr: 0.059 },
];
const COLS = [["ans", "Answers right"], ["d1", "Right report 1st"], ["p1", "Right page 1st"], ["p5", "In top 5"], ["p10", "In top 10"], ["mrr", "Rank score"]];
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

const BARS = [
  { name: "Given the right pages", note: "best possible", v: 67, ghost: true },
  { name: "SelfGraph", note: "no GPU", v: 61, main: true },
  { name: "Normal AI search", note: "vector, bge-small", v: 35 },
  { name: "Small AI search", note: "vector, WordLlama", v: 20 },
  { name: "Keyword search", note: "BM25", v: 18 },
];

function Bars() {
  const ref = useRef(null);
  useEffect(() => {
    const tl = gsap.timeline();
    tl.fromTo(ref.current.querySelectorAll("[data-bar]"), { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: "power3.out", stagger: 0.08, transformOrigin: "left center" });
    return () => tl.kill();
  }, []);
  return (
    <div ref={ref} className="space-y-3">
      {BARS.map((b) => (
        <div key={b.name + b.note} className="grid grid-cols-[120px_1fr_44px] items-center gap-3 sm:grid-cols-[170px_1fr_48px]">
          <div className="min-w-0">
            <div className={cn("truncate text-xs", b.main ? "font-medium text-zinc-50" : "text-zinc-300")}>{b.name}</div>
            {b.note && <div className="truncate text-2xs text-zinc-500">{b.note}</div>}
          </div>
          <div className="h-7 rounded-md bg-white/[0.04]">
            <div data-bar className={cn("h-7 rounded-md", b.main ? "bg-[#0a84ff]" : b.ghost ? "border border-dashed border-zinc-600" : "bg-zinc-700")} style={{ width: `${b.v}%` }} />
          </div>
          <div className={cn("text-right text-sm tabular-nums", b.main ? "font-semibold text-zinc-50" : "text-zinc-400")}>{b.v}%</div>
        </div>
      ))}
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
  return (
    <ScrollArea className="h-full">
      <div className="mx-auto max-w-5xl px-5 pb-16 pt-8 sm:px-8">
        <div className="flex items-center gap-1.5 text-2xs uppercase tracking-wider text-zinc-500">
          FinanceBench · 150 questions · 84 reports
          <Info>Every system searches the same 12,013 pages and none is told which report to use. The same free AI model reads each system's top 5 pages and writes the answer. Answers are marked against FinanceBench's expected answers.</Info>
        </div>
        <div className="mt-3 flex items-baseline gap-3">
          <CountUp to={61} suffix="%" duration={1.2} className="text-6xl font-semibold tracking-tight text-zinc-50 tabular-nums" />
          <span className="text-sm text-zinc-400">of answers right. Normal AI search gets 35%.</span>
        </div>

        <div className="mt-8 rounded-xl border border-line bg-panel p-5 sm:p-6">
          <div className="mb-4 text-xs text-zinc-400">Answers right, out of 150</div>
          <Bars />
        </div>

        <AnimatedContent selector="[data-kpi]" stagger={0.08} className="mt-3 grid gap-3 sm:grid-cols-2">
          {[["Right page found first", 57, 15], ["Right report found first", 90, 45]].map(([t, a, b]) => (
            <div data-kpi key={t} className="rounded-xl border border-line bg-panel px-5 py-4">
              <div className="text-xs text-zinc-400">{t}</div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <CountUp to={a} suffix="%" duration={1.2} className="text-3xl font-semibold tabular-nums text-zinc-50" />
                <span className="text-xs text-zinc-500">vs {b}% normal AI search</span>
              </div>
            </div>
          ))}
        </AnimatedContent>

        <div className="mt-10">
          <h2 className="text-sm font-medium text-zinc-100">Why normal AI search misses</h2>
          <p className="mt-1 mb-5 text-xs text-zinc-500">Reports from different years look almost the same, so it grabs the wrong year.</p>
          <WrongYear />
        </div>

        <More label="Full table" className="mt-10">
        <div className="mt-3 rounded-xl border border-line">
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
            <TableCaption className="px-4 pb-3">Rank score is MRR. bge-small and the reranker ran on a free Kaggle GPU.</TableCaption>
          </Table>
        </div>
        </More>

        <More label="Every question, side by side" className="mt-3">
        <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
          <p className="text-xs text-zinc-500">Top 5 pages each. A check marks the right page.</p>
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
              <div className="mt-3 rounded-md border border-line p-3 text-xs leading-relaxed text-zinc-300"><span className="text-zinc-500">Expected answer · </span>{q.a}</div>
              <p className="mt-4 text-xs text-zinc-400">SelfGraph went to <span className="text-zinc-100">{short(q.routed[0])}</span>{q.needs.length ? <>, needs the {q.needs.join(", ")}</> : null}{q.sections.length ? <>, sections {q.sections.join(", ")}</> : null}.</p>
              <div className="mt-5 grid gap-6 sm:grid-cols-2">
                <Hits title="SelfGraph" list={q.sg} />
                <Hits title="Normal AI search (WordLlama)" list={q.vec} />
              </div>
            </div>
          )}
        </div>
        </More>
      </div>
    </ScrollArea>
  );
}
