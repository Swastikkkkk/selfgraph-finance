import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { LuArrowUpRight, LuDatabase, LuShieldCheck } from "react-icons/lu";
import AnimatedContent from "../components/reactbits/AnimatedContent.jsx";
import { ScrollArea } from "../components/ui/scroll-area.jsx";
import { Separator } from "../components/ui/separator.jsx";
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

const STEPS = [
  ["Find the company", "The catalog graph holds 32 companies with names and tickers. The question names one, or every filing is searched."],
  ["Walk to the filing", "FILED edges, ranked by the year, quarter, date and form the question asks for."],
  ["Jump to the statement or section", "HAS_STATEMENT and HAS_SECTION edges point straight at the income statement, balance sheet, cash flow statement, MD&A, segments and more."],
  ["Search inside that filing only", "BM25 over the chunks SelfGraph stored for that filing, with finance synonyms (capex means purchases of PP&E)."],
];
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
  ["New companies need a backend", "Fixed", "Add a company on What changed: upload an annual report PDF and a Python function builds the same graph in a few seconds. Fetching by ticker from SEC EDGAR needs a contact email set on the server, as SEC requires."],
  ["Answers are extracted lines", "By design", "Key lines are quoted from the cited pages. Bring your own model for a written answer; its citations are checked against the pages."],
  ["Benchmark grading is automatic", "Open", "Answers are graded by matching numbers and words to the reference answer, which can miss a right answer worded differently."],
];
const GUARDS = [
  ["Held-out routing", "336 new questions from templates written before any were run. Right filing first on all of them."],
  ["Company split", "Later rules were written from 16 companies only. Answer accuracy is 0.608 on those and 0.606 on the 16 never looked at."],
  ["No per-question logic", "Nothing in retrieval reads a question id, a gold page or a gold answer."],
  ["Reproducible", "make eval reruns every number and make check compares them with the README."],
];

export default function MethodView() {
  return (
    <ScrollArea className="h-full">
      <div className="mx-auto max-w-5xl px-5 pb-16 pt-8 sm:px-8">
        <div className="text-2xs font-medium uppercase tracking-wider text-zinc-500">Method</div>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-50">Walk the filing's structure, then search</h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-zinc-400">
          Vector search treats a 10-K as 300 loose pages. An analyst opens the right filing, turns to the cash flow statement and reads.
          SelfGraph stores that structure as a graph and retrieval follows it.
        </p>

        <div className="mt-8 rounded-xl border border-line p-5"><Schema /></div>

        <AnimatedContent selector="[data-step]" stagger={0.07} className="mt-10 grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {STEPS.map(([t, d], i) => (
            <div data-step key={t} className="flex gap-4">
              <span className="font-mono text-xs text-zinc-600">0{i + 1}</span>
              <div>
                <div className="text-sm font-medium text-zinc-100">{t}</div>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">{d}</p>
              </div>
            </div>
          ))}
        </AnimatedContent>

        <Separator className="my-10" />

        <div className="text-sm font-medium text-zinc-100">SelfGraph features this uses</div>
        <AnimatedContent selector="[data-feat]" stagger={0.04} className="mt-4 grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([t, d]) => (
            <div data-feat key={t} className="bg-canvas p-4">
              <div className="font-mono text-[11.5px] text-zinc-100">{t}</div>
              <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{d}</p>
            </div>
          ))}
        </AnimatedContent>

        <Separator className="my-10" />

        <div id="limits" className="text-sm font-medium text-zinc-100">Limitations and fixes</div>
        <p className="mt-1 text-xs text-zinc-500">What broke while building this, and what is still open.</p>
        <div className="mt-4 divide-y divide-line rounded-xl border border-line">
          {LIMITS.map(([t, st, d]) => (
            <div key={t} className="grid gap-2 px-4 py-3 text-xs sm:grid-cols-[220px_96px_1fr] sm:gap-4">
              <div className="text-zinc-200">{t}</div>
              <div><span className={st === "Fixed" ? "text-accent" : "text-zinc-500"}>{st}</span></div>
              <p className="leading-relaxed text-zinc-400">{d}</p>
            </div>
          ))}
        </div>

        <Separator className="my-10" />

        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-zinc-100"><LuShieldCheck className="h-4 w-4 text-[#0a84ff]" /> Not tuned to the test</div>
            <dl className="mt-4 divide-y divide-line">
              {GUARDS.map(([t, d]) => (
                <div key={t} className="grid grid-cols-[140px_1fr] gap-4 py-3 text-xs">
                  <dt className="text-zinc-300">{t}</dt>
                  <dd className="leading-relaxed text-zinc-400">{d}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div>
            <div className="flex items-center gap-2 text-sm font-medium text-zinc-100"><LuDatabase className="h-4 w-4 text-[#0a84ff]" /> On HydraDB, and what this site runs</div>
            <p className="mt-4 text-xs leading-relaxed text-zinc-400">
              The benchmark runs every graph on a HydraDB node built from source: the catalog and all 84 page graphs, each filing in its own
              tenant scope. 12,013 pages load in 31 minutes on 4 CPU cores and give the same top 10 pages as the embedded run on all 150 questions.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-zinc-400">
              A database node doesn't fit free static hosting, so this site serves the same graphs as static files and runs routing and search in
              your browser. It matches the Python pipeline's top 10 on 148 of 150 questions. Benchmark numbers come only from the Python run.
            </p>
            <div className="mt-5 flex flex-wrap gap-4 text-xs">
              <a href={REPO} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-zinc-200 hover:text-white">Code and harness <LuArrowUpRight className="h-3.5 w-3.5" /></a>
              <a href={REPO + "/tree/main/results"} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-zinc-200 hover:text-white">Raw results <LuArrowUpRight className="h-3.5 w-3.5" /></a>
            </div>
          </div>
        </div>
      </div>
    </ScrollArea>
  );
}
