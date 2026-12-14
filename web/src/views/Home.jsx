// Landing story for a first-time visitor: ask, the problem, the fix, the proof, then what else it does.
// Every example here is real: the Adobe answers come from the shipped graph, the wrong-year hits are
// FinanceBench question 00591 in data/benchmark.json, and the scores are the README results.
import { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import {
  LuArrowRight, LuBuilding2, LuCalendarDays, LuCheck, LuFileText, LuGithub, LuRotateCcw,
  LuSearch, LuSheet, LuWaypoints, LuX, LuZap, LuPlus,
} from "react-icons/lu";
import { PlaceholdersAndVanishInput } from "../components/aceternity/placeholders-and-vanish-input.jsx";
import CountUp from "../components/reactbits/CountUp.jsx";
import Reveal from "../components/reactbits/Reveal.jsx";
import { ScrollArea } from "../components/ui/scroll-area.jsx";
import { Button } from "../components/ui/button.jsx";
import { REPO, START } from "../lib/present.js";
import { cn } from "../lib/utils.js";

const TRY = [["Adobe free cash flow, 2017", START[0]], ["3M spending, 2018", START[1]], ["AMD margin, 2022", START[2]]];

const PATH = [
  { i: LuBuilding2, t: "Adobe", s: "company" },
  { i: LuCalendarDays, t: "2017 annual report", s: "the year asked about" },
  { i: LuSheet, t: "Cash flow statement", s: "where this number lives" },
  { i: LuFileText, t: "Page 61", s: "quoted, so you can check" },
];

function PathDemo() {
  const ref = useRef(null);
  const tl = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const q = (s) => el.querySelectorAll(s);
    tl.current = gsap.timeline({ delay: 0.4 })
      .set(q("[data-node]"), { opacity: 0.35 })
      .set(q("[data-ico]"), { color: "#71717a", borderColor: "rgba(255,255,255,0.08)" })
      .set(q("[data-fill]"), { scaleY: 0 })
      .set(q("[data-ans]"), { opacity: 0, y: 8 });
    PATH.forEach((_, k) => {
      tl.current
        .to(q("[data-node]")[k], { opacity: 1, duration: 0.25 })
        .to(q("[data-ico]")[k], { color: "#0a84ff", borderColor: "rgba(10,132,255,0.45)", duration: 0.25 }, "<");
      if (k < PATH.length - 1) tl.current.to(q("[data-fill]")[k], { scaleY: 1, duration: 0.35, ease: "power1.inOut" });
    });
    tl.current.to(q("[data-ans]"), { opacity: 1, y: 0, duration: 0.5, ease: "power3.out" });
    return () => tl.current.kill();
  }, []);
  return (
    <div ref={ref} className="rounded-2xl border border-line bg-panel p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-zinc-300">What was Adobe's free cash flow in FY2017?</p>
        <button onClick={() => tl.current.restart()} aria-label="Replay" className="rounded-md p-1.5 text-zinc-500 hover:bg-white/[0.05] hover:text-zinc-200"><LuRotateCcw className="h-3.5 w-3.5" /></button>
      </div>
      <div className="mt-5">
        {PATH.map((p, k) => (
          <div key={p.t}>
            <div data-node className="flex items-center gap-3">
              <span data-ico className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-canvas"><p.i className="h-4 w-4" /></span>
              <div className="min-w-0">
                <div className="text-sm font-medium text-zinc-100">{p.t}</div>
                <div className="text-2xs text-zinc-500">{p.s}</div>
              </div>
            </div>
            {k < PATH.length - 1 && (
              <div className="ml-[17px] h-4 w-px bg-white/[0.08]"><div data-fill className="h-full w-px origin-top bg-[#0a84ff]" /></div>
            )}
          </div>
        ))}
      </div>
      <div data-ans className="mt-5 flex items-end justify-between gap-4 border-t border-line pt-4">
        <div>
          <div className="text-4xl font-semibold tracking-tight text-zinc-50">$2.7B</div>
          <div className="mt-1 text-2xs text-zinc-500">Cash from operations $2,912.9M minus capex $178.1M</div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-2 py-1 text-2xs text-zinc-100"><LuCheck className="h-3 w-3 text-[#0a84ff]" /> from page 61</span>
      </div>
    </div>
  );
}

function Section({ title, line, children, className }) {
  return (
    <section className={cn("mx-auto max-w-4xl px-5 py-16 sm:px-8 sm:py-20", className)}>
      <Reveal stagger={0.08}>
        <h2 data-r className="text-center text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">{title}</h2>
        {line && <p data-r className="mx-auto mt-3 max-w-md text-center text-sm text-zinc-400">{line}</p>}
      </Reveal>
      <div className="mt-10">{children}</div>
    </section>
  );
}

const WRONG = [["2016 report", "page 10"], ["2016 report", "page 5"], ["2015 report", "page 4"]];

function WrongYear() {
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

const STEPS = [
  { i: LuBuilding2, t: "Find the company" },
  { i: LuCalendarDays, t: "Pick the year" },
  { i: LuSheet, t: "Open the right table" },
  { i: LuFileText, t: "Quote the page" },
];

function Steps() {
  const show = (tl, el) => tl.fromTo(el.querySelectorAll("[data-line]"), { scaleX: 0 }, { scaleX: 1, duration: 0.3, stagger: 0.12, transformOrigin: "left center" }, 0.2);
  return (
    <Reveal onShow={show} stagger={0.12} className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {STEPS.map((s, k) => (
        <div key={s.t} data-r className="relative rounded-2xl border border-line bg-panel p-5">
          <div className="text-2xs tabular-nums text-zinc-600">{k + 1}</div>
          <s.i className="mt-3 h-6 w-6 text-[#0a84ff]" />
          <div className="mt-3 text-sm font-medium text-zinc-100">{s.t}</div>
          {k < STEPS.length - 1 && <div data-line className="absolute -right-3 top-1/2 hidden h-px w-3 bg-zinc-700 md:block" />}
        </div>
      ))}
    </Reveal>
  );
}

const BARS = [["SelfGraph", 61, true], ["Normal AI search", 35], ["Keyword search", 18]];

function Proof() {
  const show = (tl, el) => tl.fromTo(el.querySelectorAll("[data-bar]"), { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: "power3.out", stagger: 0.1, transformOrigin: "left center" }, 0.1);
  return (
    <Reveal onShow={show} className="mx-auto max-w-2xl">
      <div data-r className="text-center">
        <CountUp to={61} suffix="%" duration={1.4} className="text-7xl font-semibold tracking-tight text-zinc-50 tabular-nums sm:text-8xl" />
        <div className="mt-2 text-sm text-zinc-400">of answers right</div>
      </div>
      <div data-r className="mt-10 space-y-3">
        {BARS.map(([n, v, main]) => (
          <div key={n} className="grid grid-cols-[120px_1fr_44px] items-center gap-3 sm:grid-cols-[150px_1fr_48px]">
            <span className={cn("text-xs", main ? "font-medium text-zinc-50" : "text-zinc-400")}>{n}</span>
            <div className="h-8 rounded-md bg-white/[0.04]"><div data-bar className={cn("h-8 rounded-md", main ? "bg-[#0a84ff]" : "bg-zinc-700")} style={{ width: `${v}%` }} /></div>
            <span className={cn("text-right text-sm tabular-nums", main ? "font-semibold text-zinc-50" : "text-zinc-400")}>{v}%</span>
          </div>
        ))}
      </div>
      <p data-r className="mt-6 text-center text-2xs text-zinc-600">FinanceBench: 150 real analyst questions over 84 reports. No GPU, no paid model.</p>
      <div data-r className="mt-4 text-center"><a href="#/benchmark" className="inline-flex items-center gap-1 text-xs text-zinc-300 hover:text-zinc-50">See the full results <LuArrowRight className="h-3 w-3" /></a></div>
    </Reveal>
  );
}

function Corrected() {
  return (
    <Reveal stagger={0.12} className="mx-auto max-w-xl">
      <div data-r className="rounded-2xl border border-line bg-panel p-6">
        <div className="text-xs text-zinc-500">Adobe, total assets for 2016</div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          <div>
            <div className="text-2xl font-semibold tabular-nums text-zinc-500 line-through decoration-zinc-600">$12,707.1M</div>
            <div className="mt-1 text-2xs text-zinc-600">said in the 2016 report</div>
          </div>
          <LuArrowRight className="h-5 w-5 text-zinc-600" />
          <div>
            <div className="text-2xl font-semibold tabular-nums text-zinc-50">$12,697.2M</div>
            <div className="mt-1 text-2xs text-zinc-400">corrected in the 2017 report</div>
          </div>
        </div>
      </div>
      <div data-r className="mt-5 text-center"><a href="#/changes" className="inline-flex items-center gap-1 text-xs text-zinc-300 hover:text-zinc-50">See what changed for 32 companies <LuArrowRight className="h-3 w-3" /></a></div>
    </Reveal>
  );
}

export default function Home({ onAsk }) {
  const addCompany = () => { sessionStorage.setItem("sg-open-add", "1"); location.hash = "#/changes"; };
  useEffect(() => { document.title = "SelfGraph Finance: ask an annual report, get the right number"; }, []);
  return (
    <ScrollArea className="h-full">
      <section className="mx-auto grid max-w-5xl items-center gap-10 px-5 pb-12 pt-10 sm:px-8 lg:min-h-[calc(100vh-48px)] lg:grid-cols-[1.1fr_1fr] lg:py-8">
        <Reveal stagger={0.1}>
          <div data-r className="text-xs font-medium text-[#0a84ff]">For company annual reports</div>
          <h1 data-r className="mt-3 text-4xl font-semibold leading-[1.08] tracking-tight text-zinc-50 sm:text-5xl">Ask a question.<br />Get the right number.</h1>
          <p data-r className="mt-4 text-base text-zinc-400">And the exact page it came from.</p>
          <div data-r className="mt-7">
            <PlaceholdersAndVanishInput placeholders={START} onSubmit={(q) => q.trim() && onAsk(q.trim())} leading={<LuZap className="h-4 w-4" />} />
          </div>
          <div data-r className="mt-3 flex flex-wrap gap-2">
            {TRY.map(([l, q]) => (
              <button key={l} onClick={() => onAsk(q)} className="rounded-full border border-line px-3 py-1 text-xs text-zinc-400 hover:border-white/20 hover:text-zinc-100">{l}</button>
            ))}
          </div>
        </Reveal>
        <PathDemo />
      </section>

      <Section title="Normal AI search grabs the wrong year." line="Reports from different years look almost the same.">
        <WrongYear />
      </Section>

      <Section title="SelfGraph narrows down first, like an analyst." line="Then it searches only the page that matters.">
        <Steps />
      </Section>

      <Section title="It gets more answers right.">
        <Proof />
      </Section>

      <Section title="Companies fix old numbers. You see both.">
        <Corrected />
      </Section>

      <Section title="Any US company. Type a ticker." line="Its graph is built in seconds.">
        <Reveal className="flex flex-wrap justify-center gap-3">
          <Button data-r onClick={addCompany}><LuPlus /> Add a company</Button>
          <Button data-r variant="outline" onClick={() => onAsk(START[0])}><LuZap /> Ask a question</Button>
        </Reveal>
      </Section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-6 text-2xs text-zinc-500 sm:px-8">
          <span>Built on SelfGraph and HydraDB for Prove It.</span>
          <a href={REPO} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 hover:text-zinc-200"><LuGithub className="h-3.5 w-3.5" /> Source</a>
        </div>
      </footer>
    </ScrollArea>
  );
}
