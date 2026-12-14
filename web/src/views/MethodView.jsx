import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { LuArrowUpRight, LuDatabase, LuShieldCheck, LuBuilding2, LuFileText, LuTable, LuFileSearch, LuChevronRight } from "react-icons/lu";
import { More, Info } from "../components/ui/more.jsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip.jsx";
import { cn } from "../lib/utils.js";
import AnimatedContent from "../components/reactbits/AnimatedContent.jsx";
import { ScrollArea } from "../components/ui/scroll-area.jsx";
import { REPO } from "../lib/present.js";

const NODES = [
  { id: "c", x: 20, y: 86, w: 120, t: "Company", s: "32, names and tickers" },
  { id: "f", x: 196, y: 86, w: 128, t: "Filing", s: "84, year, quarter, form" },
  { id: "st", x: 380, y: 26, w: 140, t: "Statement", s: "income, balance, cash flow" },
  { id: "se", x: 380, y: 146, w: 140, t: "Section", s: "MD&A, segments, risk, 9 more" },
  { id: "p", x: 576, y: 86, w: 124, t: "Page", s: "12,013, a text source each" },
];
const EDGES = [["c", "f", "FILED"], ["f", "st", "HAS_STATEMENT"], ["f", "se", "HAS_SECTION"], ["st", "p", "pages", true], ["se", "p", "pages", true]];
const H = 44;
const byId = Object.fromEntries(NODES.map((n) => [n.id, n]));

function Schema() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const paths = el.querySelectorAll("path[data-e]");
    paths.forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
    const tl = gsap.timeline({ delay: 0.2 });
    tl.fromTo(el.querySelectorAll("[data-n]"), { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.1 })
      .to(paths, { strokeDashoffset: 0, duration: 0.45, stagger: 0.1, ease: "power1.inOut" }, 0.25)
      .fromTo(el.querySelectorAll("[data-l]"), { opacity: 0 }, { opacity: 1, duration: 0.3, stagger: 0.1 }, 0.6);
    return () => tl.kill();
  }, []);
  return (
    <svg ref={ref} viewBox="0 0 720 216" className="w-full" role="img" aria-label="SelfGraph schema">
      {EDGES.map(([a, b, l, dashed]) => {
        const A = byId[a], B = byId[b];
        const x1 = A.x + A.w, y1 = A.y + H / 2, x2 = B.x, y2 = B.y + H / 2, mx = (x1 + x2) / 2;
        return (
          <g key={a + b}>
            <path data-e d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`} fill="none" className="stroke-zinc-600" strokeWidth="1.25" />
            {dashed && <path d={`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`} fill="none" className="stroke-canvas" strokeWidth="1.5" strokeDasharray="0 6 3 0" />}
            <text data-l x={mx} y={(y1 + y2) / 2 - 6} textAnchor="middle" className="fill-zinc-500 font-mono text-[9px]">{l}</text>
          </g>
        );
      })}
      {NODES.map((n) => (
        <g key={n.id} transform={`translate(${n.x},${n.y})`}><g data-n>
          <rect width={n.w} height={H} rx="8" className="fill-[#161618] stroke-white/10" />
          <text x="12" y="19" className="fill-zinc-100 text-[12.5px] font-medium">{n.t}</text>
          <text x="12" y="34" className="fill-zinc-500 text-[9.5px]">{n.s}</text>
        </g></g>
      ))}
    </svg>
  );
}

const FEATURES = [
  ["insert.facts", "Catalog, statements, sections and every figure go in as facts with evidence: the page and the line they came from."],
  ["insert.text with source ids", "Each page is a source (doc#p12), so any passage or fact can be traced to its page."],
  ["Schema with aliases", "Company, Filing, Metric, Figure, Amount and RiskTopic types. A question that says issuer, risk factor or a ticker still lands."],
  ["Supersede on contradiction", "A figure holds one value. When a later report restates it, the old value is retired, not deleted."],
  ["Versions and history", "relations.list with retired versions and relations.versions give every number ever reported and which reports stated it."],
  ["Certification", "A figure two reports state the same way is certified, so it stays current and ranks first."],
  ["replace_source diff", "Item 1A is one source per company, replaced by each new report. The source diff is the list of risks added and dropped."],
  ["check_answerable", "Before export, each company graph is checked for the terms a question would need, with no model."],
  ["HydraDB store", "The benchmark graphs run on a HydraDB node, one tenant scope per filing."],
];
const LIMITS = [
  ["HydraDB lookups stalled on large graphs", "Fixed", "Lookups by a list of ids scanned the whole label. IndexedHydraDBStore sends indexed lookups instead."],
  ["Every filing in one database", "Fixed", "Lookups for one filing touched all the others. Each filing now has its own tenant scope."],
  ["Statement tables misread", "Fixed", "Dot leaders (Adobe 2015), oldest-first year columns (Amazon) and labels like \"(PP&E)\" or \"attributable to 3M\" broke the figure parser. When the statement index misses a statement, its heading is found on the page instead."],
  ["Risk factors not found", "Mostly fixed", "The section index missed Item 1A in 26 of 64 annual reports. A heading finder that skips contents pages and cross references finds 62."],
  ["Thin text extraction", "Open", "No LLM key and no spaCy model here, so free-text extraction runs on SelfGraph's regex tier. Figures come from a table parser instead."],
  ["New companies need a backend", "Fixed", "Add a company on What changed: type a ticker or upload an annual report PDF, and a Python function builds the same graph in seconds."],
  ["Answers are extracted lines", "By design", "Key lines are quoted from the cited pages. Bring your own model for a written answer; its citations are checked against the pages."],
  ["Benchmark grading is automatic", "Open", "Answers are graded by matching numbers and words to the reference answer, which can miss a right answer worded differently."],
];

const FLOW = [
  { i: LuBuilding2, t: "Company", d: "named in the question" },
  { i: LuFileText, t: "Filing", d: "right year and form" },
  { i: LuTable, t: "Statement or section", d: "cash flow, MD&A, risks" },
  { i: LuFileSearch, t: "Page", d: "search only there" },
];
const PROOF = [
  ["336 / 336", "held-out questions routed to the right filing", "Templates written before any were run."],
  ["0.606", "accuracy on 16 companies never looked at", "0.608 on the 16 the rules were written from."],
  ["0", "question ids, gold pages or gold answers read", "Nothing in retrieval reads them."],
  ["make eval", "reruns every number", "make check compares them with the README."],
];
const HYDRA = [
  ["84", "filing graphs on a HydraDB node"],
  ["31 min", "to load 12,013 pages on 4 CPUs"],
  ["150 / 150", "same top 10 as the embedded run"],
  ["148 / 150", "same top 10 in your browser"],
];
const tone = (st) => (st === "Fixed" ? "border-accent/40 text-zinc-100" : "border-line text-zinc-500");

function Flow() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const tl = gsap.timeline({ delay: 0.1 });
    tl.fromTo(el.querySelectorAll("[data-f]"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.15, ease: "power2.out" })
      .fromTo(el.querySelectorAll("[data-a]"), { opacity: 0, x: -6 }, { opacity: 1, x: 0, duration: 0.3, stagger: 0.15 }, 0.25);
    return () => tl.kill();
  }, []);
  return (
    <div ref={ref} className="grid gap-2 sm:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] sm:items-center">
      {FLOW.map((f, i) => (
        <div key={f.t} className="contents">
          <div data-f className="flex items-center gap-3 rounded-xl border border-line bg-panel p-4 sm:flex-col sm:items-start">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.05] text-[#0a84ff]"><f.i className="h-[18px] w-[18px]" /></span>
            <div>
              <div className="text-sm font-medium text-zinc-100">{f.t}</div>
              <div className="text-2xs text-zinc-500">{f.d}</div>
            </div>
          </div>
          {i < FLOW.length - 1 && <LuChevronRight data-a className="mx-auto hidden h-4 w-4 text-zinc-600 sm:block" />}
        </div>
      ))}
    </div>
  );
}

export default function MethodView() {
  return (
    <ScrollArea className="h-full">
      <div className="mx-auto max-w-5xl px-5 pb-16 pt-8 sm:px-8">
        <div className="flex items-center gap-1.5">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50">How it works</h1>
          <Info>Vector search treats a 10-K as 300 loose pages. An analyst opens the right filing, turns to the statement and reads. SelfGraph stores that structure as a graph and retrieval follows it.</Info>
        </div>
        <p className="mt-1 text-sm text-zinc-400">Walk the filing like an analyst, then search.</p>

        <div className="mt-6"><Flow /></div>
        <More label="Graph schema" className="mt-4"><div className="mt-3 rounded-xl border border-line p-5"><Schema /></div></More>

        <div className="mt-10 text-sm font-medium text-zinc-100">SelfGraph features used</div>
        <AnimatedContent selector="[data-feat]" stagger={0.03} className="mt-3 flex flex-wrap gap-2">
          {FEATURES.map(([t, d]) => (
            <Tooltip key={t}>
              <TooltipTrigger asChild>
                <button data-feat className="rounded-lg border border-line bg-panel px-3 py-1.5 font-mono text-[11.5px] text-zinc-200 hover:border-zinc-600">{t}</button>
              </TooltipTrigger>
              <TooltipContent className="max-w-[280px] text-xs leading-relaxed">{d}</TooltipContent>
            </Tooltip>
          ))}
        </AnimatedContent>

        <div id="limits" className="mt-10 text-sm font-medium text-zinc-100">Limitations and fixes</div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {LIMITS.map(([t, st, d]) => (
            <div key={t} className="rounded-xl border border-line bg-panel px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="text-xs text-zinc-200">{t}</div>
                <span className={cn("shrink-0 rounded-md border px-1.5 py-0.5 text-2xs", tone(st))}>{st}</span>
              </div>
              <More label="Details" className="mt-1.5"><p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{d}</p></More>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-zinc-100"><LuShieldCheck className="h-4 w-4 text-[#0a84ff]" /> Not tuned to the test</div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {PROOF.map(([n, l, tip]) => (
                <div key={l} className="rounded-xl border border-line bg-panel px-4 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold tabular-nums text-zinc-50 text-lg">{n}</div>
                    <Info>{tip}</Info>
                  </div>
                  <div className="mt-0.5 text-2xs leading-snug text-zinc-500">{l}</div>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-zinc-100"><LuDatabase className="h-4 w-4 text-[#0a84ff]" /> On HydraDB</div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {HYDRA.map(([n, l]) => (
                <div key={l} className="rounded-xl border border-line bg-panel px-4 py-3">
                  <div className="text-lg font-semibold tabular-nums text-zinc-50">{n}</div>
                  <div className="mt-0.5 text-2xs leading-snug text-zinc-500">{l}</div>
                </div>
              ))}
            </div>
            <More label="Why the site runs in your browser" className="mt-3">
              <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                A database node doesn't fit free static hosting, so the site serves the same graphs as static files and runs routing and search
                in your browser. Benchmark numbers come only from the Python run on HydraDB.
              </p>
            </More>
            <div className="mt-4 flex flex-wrap gap-4 text-xs">
              <a href={REPO} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-zinc-200 hover:text-white">Code <LuArrowUpRight className="h-3.5 w-3.5" /></a>
              <a href={REPO + "/tree/main/results"} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-zinc-200 hover:text-white">Raw results <LuArrowUpRight className="h-3.5 w-3.5" /></a>
            </div>
          </div>
        </div>
      </div>
    </ScrollArea>
  );
}
