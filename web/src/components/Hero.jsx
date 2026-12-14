import { LuArrowRight } from "react-icons/lu";
import { SplitText, CountUp, Card } from "./ui.jsx";
export default function Hero() {
  const stats = [
    { v: 61, s: "%", label: "answers right with SelfGraph", sub: "vector RAG: 35%, same free 7B model" },
    { v: 100, s: "%", label: "right filing first", sub: "on 336 held-out questions" },
    { v: 0, s: "", p: "$", label: "per question", sub: "retrieval runs on CPU, no API key" },
  ];
  return (
    <section id="top" className="mx-auto max-w-6xl px-5 pb-10 pt-16 sm:pt-24">
      <p className="mb-5 text-sm font-medium text-blue-600">Built on SelfGraph, every graph on HydraDB</p>
      <h1 className="font-display text-4xl font-semibold leading-[1.1] tracking-tight sm:text-6xl">
        <SplitText text="A filing analyst you can check." />
      </h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-zinc-600">
        Ask about a company's 10-K, 10-Q or earnings release. SelfGraph Finance walks a graph from the company to the
        filing to the statement or section you need, and shows the exact pages behind the answer.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <a href="#ask" className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-3 text-sm font-medium text-white hover:bg-zinc-800">
          Ask a filing <LuArrowRight className="h-4 w-4" />
        </a>
        <a href="#benchmark" className="inline-flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-5 py-3 text-sm font-medium text-zinc-800 hover:border-zinc-300">
          See the benchmark
        </a>
      </div>
      <div className="mt-14 grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <Card key={s.label} className="p-6">
            <div className="font-display text-4xl font-semibold tracking-tight"><CountUp to={s.v} suffix={s.s} prefix={s.p || ""} /></div>
            <div className="mt-2 text-sm font-medium text-zinc-900">{s.label}</div>
            <div className="mt-0.5 text-sm text-zinc-500">{s.sub}</div>
          </Card>
        ))}
      </div>
    </section>
  );
}
