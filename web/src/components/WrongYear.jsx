// The wrong-year example: real top-3 hits for FinanceBench question 00591 in data/benchmark.json.
import Reveal from "./reactbits/Reveal.jsx";
import { LuCheck, LuSearch, LuWaypoints, LuX } from "react-icons/lu";

const WRONG = [["2016 report", "page 10"], ["2016 report", "page 5"], ["2015 report", "page 4"]];

export default function WrongYear() {
  const show = (tl, el) => {
    tl.fromTo(el.querySelectorAll("[data-x]"), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.3, stagger: 0.12 }, "-=0.2")
      .fromTo(el.querySelectorAll("[data-ok]"), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2)" });
  };
  return (
    <Reveal onShow={show} stagger={0.1} className="space-y-4">
      <div data-r className="mx-auto w-fit max-w-full rounded-full border border-line bg-panel px-4 py-2 text-center text-sm text-zinc-200">
        Is Adobe's free cash flow conversion improving in <span className="font-semibold text-zinc-50">2022</span>?
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div data-r className="rounded-2xl border border-line bg-panel p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-zinc-300"><LuSearch className="h-4 w-4 text-zinc-500" /> Normal AI search</div>
          <ul className="mt-4 space-y-2">
            {WRONG.map(([r, p]) => (
              <li key={r + p} className="flex items-center gap-3 rounded-lg border border-line bg-canvas px-3 py-2.5">
                <span data-x className="flex h-5 w-5 items-center justify-center rounded-full bg-white/[0.06]"><LuX className="h-3 w-3 text-zinc-400" /></span>
                <span className="text-sm text-zinc-400">Adobe <span className="text-zinc-200 line-through decoration-zinc-500">{r}</span></span>
                <span className="ml-auto text-2xs text-zinc-600">{p}</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-zinc-500">Wrong year, so the answer is wrong.</p>
        </div>
        <div data-r className="rounded-2xl border border-[#0a84ff]/30 bg-panel p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-zinc-100"><LuWaypoints className="h-4 w-4 text-[#0a84ff]" /> SelfGraph</div>
          <div className="mt-4 flex items-center gap-3 rounded-lg border border-[#0a84ff]/30 bg-accent-soft/40 px-3 py-2.5">
            <span data-ok className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0a84ff]"><LuCheck className="h-3 w-3 text-white" /></span>
            <span className="text-sm text-zinc-200">Adobe <span className="font-medium text-zinc-50">2022 report</span></span>
            <span className="ml-auto text-2xs text-zinc-400">page 57</span>
          </div>
          <p className="mt-4 text-xs text-zinc-400">It goes to the year you asked about first.</p>
        </div>
      </div>
      <p data-r className="text-center text-2xs text-zinc-600">Real results for FinanceBench question 591, same pages for both.</p>
    </Reveal>
  );
}
