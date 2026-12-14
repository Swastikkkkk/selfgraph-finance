import { LuBuilding2, LuFileText, LuTable2, LuLayers, LuShieldCheck, LuGitBranch } from "react-icons/lu";
import { Card } from "./ui.jsx";
import { REPO } from "./Nav.jsx";

const STEPS = [
  [LuBuilding2, "Find the company", "The catalog graph holds 32 companies with names and tickers. The question names one."],
  [LuFileText, "Walk to the filing", "Company FILED Filing edges. Filings are ranked by the year, quarter, date and form the question asks for."],
  [LuTable2, "Jump to the statement or section", "Filing HAS_STATEMENT and HAS_SECTION edges point at the income statement, balance sheet, cash flow statement, MD&A, segments and more."],
  [LuLayers, "Search inside that filing only", "BM25 passage search over the chunks SelfGraph stored for that filing, with finance synonyms (capex means purchases of PP&E)."],
];
const GUARDS = [
  ["Held-out routing", "336 new questions from templates written before any were run. Right filing first: 100%."],
  ["Company split", "Later rules were written from 16 companies only. Answer accuracy 0.608 on those, 0.606 on the 16 never looked at."],
  ["No per-question logic", "Nothing in retrieval reads a question id, gold page or gold answer."],
  ["Reproducible", "make eval reruns every number; make check compares with the README."],
];

export default function How() {
  return (
    <section id="how" className="mx-auto max-w-6xl px-5 py-12">
      <h2 className="font-display text-3xl font-semibold tracking-tight">How it works</h2>
      <div className="mt-8 grid gap-4 md:grid-cols-4">
        {STEPS.map(([Icon, t, d], i) => (
          <Card key={t} className="p-5">
            <div className="flex items-center justify-between"><Icon className="h-5 w-5 text-blue-600" /><span className="font-mono text-xs text-zinc-400">0{i + 1}</span></div>
            <div className="mt-4 font-medium">{t}</div>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">{d}</p>
          </Card>
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center gap-2 font-medium"><LuShieldCheck className="h-5 w-5 text-blue-600" /> Not tuned to the test</div>
          <dl className="mt-4 space-y-3">
            {GUARDS.map(([t, d]) => (<div key={t} className="text-sm"><dt className="font-medium">{t}</dt><dd className="text-zinc-600">{d}</dd></div>))}
          </dl>
        </Card>
        <Card className="p-6">
          <div className="flex items-center gap-2 font-medium"><LuGitBranch className="h-5 w-5 text-blue-600" /> On HydraDB, and what this site runs</div>
          <p className="mt-4 text-sm leading-relaxed text-zinc-600">
            The benchmark runs every graph on a HydraDB node built from source: the catalog and all 84 page graphs, each filing in its own
            tenant scope, 12,013 pages loaded in 31 minutes on 4 CPU cores, with the same top 10 pages as the embedded run on all 150 questions.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-zinc-600">
            A database node doesn't fit free static hosting, so this site serves the same graphs exported to static files and runs the
            routing and search in your browser. It matches the Python pipeline's top 10 pages on 148 of 150 questions. The benchmark
            numbers come only from the Python run.
          </p>
          <a href={REPO} target="_blank" rel="noreferrer" className="mt-4 inline-block text-sm font-medium text-blue-600 hover:text-blue-700">Code, harness and results on GitHub</a>
        </Card>
      </div>
    </section>
  );
}
