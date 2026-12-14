// Landing page, kept short: what it is, the video, who uses it, how accurate it is, then a guided way in.
// The wrong-year example lives on the Results page and the corrections example on What changed.
// Every example is real: the Adobe answers come from the shipped graph, the wrong-year hits are FinanceBench
// question 00591 in data/benchmark.json, the scores are the README results, and the use-case questions are
// benchmark questions.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { VideoModal } from "../components/aceternity/hero-video-dialog.jsx";
import { Macbook } from "../components/aceternity/macbook.jsx";
import { PlaceholdersAndVanishInput } from "../components/aceternity/placeholders-and-vanish-input.jsx";
import BlurText from "../components/reactbits/BlurText.jsx";
import RotatingText from "../components/reactbits/RotatingText.jsx";
import SpotlightCard from "../components/reactbits/SpotlightCard.jsx";
import LogoLoop from "../components/reactbits/LogoLoop.jsx";
import Magnet from "../components/reactbits/Magnet.jsx";
import DotGrid from "../components/reactbits/DotGrid.jsx";
import CountUp from "../components/reactbits/CountUp.jsx";
import Reveal from "../components/reactbits/Reveal.jsx";
import { JOURNEY } from "../lib/journey.js";
import { useLaunchVideo } from "../lib/media.js";
import { loadCatalog } from "../lib/data.js";
import gsap from "gsap";
import {
  LuArrowRight, LuBuilding2, LuCalendarDays, LuCheck, LuFileText, LuRotateCcw,
  LuSearch, LuSheet, LuWaypoints, LuX, LuZap, LuPlus, LuPlay, LuTerminal, LuArrowUpRight,
  LuMessageSquareText, LuHistory, LuChartColumn, LuTrendingUp, LuLandmark, LuScale, LuBriefcase,
  LuGraduationCap, LuFileSearch,
} from "react-icons/lu";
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

const Q = "What was Adobe's free cash flow in FY2017?";
const SOURCE = [
  ["Net cash provided by operating activities", "2,912.9"],
  ["Purchases of property and equipment", "(178.1)"],
];

function ProductDemo() {
  const ref = useRef(null);
  const tl = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const q = (s) => el.querySelectorAll(s);
    const one = (s) => el.querySelector(s);
    const typed = one("[data-typed]"), amount = one("[data-amount]");
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) { typed.textContent = Q; amount.textContent = "$2.7B"; return; }
    const t = { n: 0 }, v = { n: 0 };
    tl.current = gsap.timeline({ delay: 0.5, repeat: -1, repeatDelay: 3.5 })
      .set(t, { n: 0 }).set(v, { n: 0 })
      .call(() => { typed.textContent = ""; amount.textContent = "$0.0B"; })
      .set(q("[data-step]"), { opacity: 0.3 })
      .set(q("[data-ico]"), { color: "#71717a", borderColor: "rgba(255,255,255,0.08)", backgroundColor: "rgba(255,255,255,0.02)" })
      .set(q("[data-check]"), { opacity: 0, scale: 0.6 })
      .set(one("[data-bar]"), { scaleX: 0 })
      .set(q("[data-ans]"), { opacity: 0, y: 10 })
      .set(q("[data-row]"), { backgroundColor: "rgba(10,132,255,0)" })
      .to(t, { n: Q.length, duration: 1.3, ease: "none", onUpdate: () => { typed.textContent = Q.slice(0, Math.round(t.n)); } });
    PATH.forEach((_, k) => {
      tl.current
        .to(one("[data-bar]"), { scaleX: (k + 1) / PATH.length, duration: 0.35, ease: "power2.inOut" })
        .to(q("[data-step]")[k], { opacity: 1, duration: 0.25 }, "<0.15")
        .to(q("[data-ico]")[k], { color: "#0a84ff", borderColor: "rgba(10,132,255,0.5)", backgroundColor: "rgba(10,132,255,0.08)", duration: 0.25 }, "<")
        .to(q("[data-check]")[k], { opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2)" }, "<0.1");
    });
    tl.current
      .to(q("[data-ans]"), { opacity: 1, y: 0, duration: 0.5, ease: "power3.out", stagger: 0.12 }, "+=0.1")
      .to(v, { n: 2.7, duration: 0.9, ease: "power2.out", onUpdate: () => { amount.textContent = "$" + v.n.toFixed(1) + "B"; } }, "<")
      .to(q("[data-row]"), { backgroundColor: "rgba(10,132,255,0.10)", duration: 0.3, stagger: 0.25 }, "<0.3");
    return () => tl.current && tl.current.kill();
  }, []);

  return (
    <div ref={ref} className="relative">
      <div aria-hidden className="absolute inset-x-8 -bottom-3 top-3 rounded-2xl border border-line bg-panel/50 sm:inset-x-14 sm:-bottom-5" />
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.1] bg-panel shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)]">
        <div className="flex items-center gap-3 border-b border-line bg-raised/60 px-4 py-3">
          <div className="hidden gap-1.5 sm:flex">
            <span className="h-2.5 w-2.5 rounded-full bg-white/[0.12]" /><span className="h-2.5 w-2.5 rounded-full bg-white/[0.12]" /><span className="h-2.5 w-2.5 rounded-full bg-white/[0.12]" />
          </div>
          <div className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-2 sm:mx-auto sm:max-w-lg">
            <LuSearch className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
            <span className="truncate text-left text-xs text-zinc-200 sm:text-sm"><span data-typed>{Q}</span><span className="ml-px inline-block h-3.5 w-px translate-y-0.5 animate-pulse bg-zinc-300" /></span>
          </div>
          <button onClick={() => tl.current && tl.current.restart()} aria-label="Replay" className="rounded-md p-1.5 text-zinc-500 hover:bg-white/[0.05] hover:text-zinc-200"><LuRotateCcw className="h-3.5 w-3.5" /></button>
        </div>

        <div className="p-4 sm:p-6">
          <div className="relative">
            <div className="absolute left-0 right-0 top-0 hidden h-px bg-white/[0.06] sm:block"><div data-bar className="h-full origin-left bg-[#0a84ff]" /></div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3 sm:pt-5">
              {PATH.map((p) => (
                <div key={p.t} data-step className="flex items-center gap-3 rounded-xl border border-line bg-canvas/60 p-3 text-left">
                  <span data-ico className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border">
                    <p.i className="h-4 w-4" />
                    <span data-check className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#0a84ff] text-white"><LuCheck className="h-2.5 w-2.5" /></span>
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-zinc-100 sm:text-sm">{p.t}</div>
                    <div className="truncate text-2xs text-zinc-500">{p.s}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:mt-5 sm:grid-cols-[0.9fr_1.1fr]">
            <div data-ans className="flex flex-col justify-between rounded-xl border border-line bg-canvas/60 p-4 text-left sm:p-5">
              <div className="text-2xs font-medium uppercase tracking-[0.12em] text-zinc-500">Answer</div>
              <div data-amount className="mt-2 text-4xl font-semibold tabular-nums tracking-tight text-zinc-50 sm:text-5xl">$2.7B</div>
              <div className="mt-2 text-2xs text-zinc-500">Cash from operations minus capital spending</div>
            </div>
            <div data-ans className="rounded-xl border border-line bg-canvas/60 p-4 text-left sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-2xs font-medium uppercase tracking-[0.12em] text-zinc-500"><LuFileText className="h-3.5 w-3.5" /> Source</div>
                <span className="rounded-md border border-line px-1.5 py-0.5 text-2xs text-zinc-400">Adobe 10-K 2017, page 61</span>
              </div>
              <div className="mt-3 space-y-1">
                {SOURCE.map(([l, n]) => (
                  <div key={l} data-row className="flex items-center justify-between gap-3 rounded-md px-2 py-1.5 text-xs">
                    <span className="truncate text-zinc-300">{l}</span>
                    <span className="shrink-0 font-mono tabular-nums text-zinc-100">{n}</span>
                  </div>
                ))}
              </div>
              <div className="mt-2 px-2 text-2xs text-zinc-500">In millions of US dollars</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const SELFGRAPH = "https://github.com/hydra-db/selfgraph";
const HYDRADB = "https://github.com/hydra-db/hydradb";
const ICONS = { research: LuMessageSquareText, changes: LuHistory, benchmark: LuChartColumn, method: LuWaypoints };
const SHORT = {
  research: "Number, path and page.",
  changes: "32 companies, year by year.",
  benchmark: "150 real analyst questions.",
  method: "The graph behind it.",
};

function Title({ children, sub, center }) {
  return (
    <div className={cn("max-w-2xl", center && "mx-auto text-center")}>
      <BlurText as="h2" text={children} className="text-3xl font-semibold tracking-tight text-zinc-50 sm:text-[2.6rem] sm:leading-[1.1]" />
      {sub && <Reveal><p data-r className={cn("mt-3 text-base text-zinc-400", center && "mx-auto")}>{sub}</p></Reveal>}
    </div>
  );
}

// Who uses it: each card is a real benchmark question, one tap away.
const USES = [
  { i: LuTrendingUp, t: "Equity research", q: "What drove the change in AMD's gross margin in FY2022?" },
  { i: LuLandmark, t: "Credit and lending", q: "Does Paypal have positive working capital based on FY2022 data?" },
  { i: LuScale, t: "Risk and legal review", q: "Has Boeing reported any materially important ongoing legal battles from FY2022?" },
  { i: LuBriefcase, t: "Investing", q: "Is Verizon a capital intensive business based on FY 2022 data?" },
  { i: LuFileSearch, t: "Audit and restatements", href: "#/changes", q: "Which numbers did a company correct a year later?" },
  { i: LuGraduationCap, t: "Learning finance", q: "What was Adobe's free cash flow in FY2017?" },
];

function Uses({ onAsk }) {
  return (
    <Reveal stagger={0.05} className="grid grid-cols-2 gap-2.5 lg:grid-cols-3">
      {USES.map((u) => (
        <div key={u.t} data-r>
          <SpotlightCard as="button" onClick={() => (u.href ? (location.hash = u.href) : onAsk(u.q))}
            className="h-full w-full p-4 text-left transition-colors hover:border-white/15">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-canvas"><u.i className="h-4 w-4 text-zinc-200" /></span>
              <span className="text-sm font-medium text-zinc-50">{u.t}</span>
              <LuArrowUpRight className="ml-auto hidden h-4 w-4 shrink-0 text-zinc-600 transition-all group-hover/spot:text-zinc-200 sm:block" />
            </div>
            <div className="mt-2.5 line-clamp-2 text-xs leading-snug text-zinc-500 group-hover/spot:text-zinc-300">"{u.q}"</div>
          </SpotlightCard>
        </div>
      ))}
    </Reveal>
  );
}

// Accuracy at a glance: the headline number, two supporting numbers, then the head-to-head.
const STATS = [["90%", "right report first"], ["100%", "right report on 336 new questions"]];
const VERSUS = [["SelfGraph", 61, true], ["Normal AI search", 35], ["Keyword search", 18]];

function Accuracy() {
  const show = (tl, el) => tl.fromTo(el.querySelectorAll("[data-bar]"), { scaleX: 0 }, { scaleX: 1, duration: 1, ease: "power3.out", stagger: 0.12, transformOrigin: "left center" }, 0.2);
  return (
    <Reveal onShow={show} stagger={0.1} className="grid gap-6 rounded-2xl border border-line bg-panel p-5 sm:p-7 md:grid-cols-[1fr_1.35fr] md:items-center md:gap-10">
      <div data-r>
        <div className="flex items-baseline gap-2">
          <CountUp to={61} suffix="%" duration={1.2} className="text-5xl font-semibold tracking-tight tabular-nums text-zinc-50" />
          <span className="text-sm text-zinc-400">answers right</span>
        </div>
        <p className="mt-1.5 text-xs text-zinc-500">Tested on 150 real analyst questions.</p>
        <div className="mt-5 flex gap-8">
          {STATS.map(([v, t]) => (
            <div key={t}><div className="text-lg font-semibold tabular-nums text-zinc-100">{v}</div><div className="max-w-[130px] text-2xs leading-snug text-zinc-500">{t}</div></div>
          ))}
        </div>
      </div>
      <div data-r>
        <div className="mb-4 flex items-center justify-between gap-3 text-xs">
          <span className="text-zinc-400">Answers right</span>
          <a href="#/benchmark" className="inline-flex items-center gap-1 text-zinc-300 hover:text-zinc-50">Full results <LuArrowRight className="h-3 w-3" /></a>
        </div>
        <div className="space-y-2.5">
          {VERSUS.map(([n, v, main]) => (
            <div key={n} className="grid grid-cols-[104px_1fr_40px] items-center gap-3 sm:grid-cols-[130px_1fr_44px]">
              <span className={cn("text-xs", main ? "font-medium text-zinc-50" : "text-zinc-500")}>{n}</span>
              <div className="h-2.5 rounded-full bg-white/[0.04]"><div data-bar className={cn("h-2.5 rounded-full", main ? "bg-[#0a84ff]" : "bg-zinc-700")} style={{ width: `${v}%` }} /></div>
              <span className={cn("text-right text-sm tabular-nums", main ? "font-semibold text-zinc-50" : "text-zinc-500")}>{v}%</span>
            </div>
          ))}
        </div>
      </div>
    </Reveal>
  );
}

function Companies({ onAsk }) {
  const [names, setNames] = useState([]);
  useEffect(() => {
    loadCatalog().then((c) => {
      const by = new Map();
      for (const f of c.filings) if (!by.has(f.company)) by.set(f.company, f.sector);
      setNames([...by.entries()]);
    });
  }, []);
  if (!names.length) return <div className="h-[92px]" />;
  const half = Math.ceil(names.length / 2);
  const chip = ([n, s]) => (
    <button onClick={() => onAsk(`What was ${n}'s total revenue?`)}
      className="flex items-center gap-2 whitespace-nowrap rounded-full border border-line bg-panel px-3.5 py-1.5 text-sm text-zinc-300 transition-colors hover:border-white/20 hover:text-zinc-50">
      <LuBuilding2 className="h-3.5 w-3.5 text-zinc-500" />{n}{s && <span className="text-2xs text-zinc-600">{s}</span>}
    </button>
  );
  return (
    <div className="space-y-3">
      <LogoLoop items={names.slice(0, half)} render={chip} speed={55} />
      <LogoLoop items={names.slice(half)} render={chip} speed={60} reverse />
    </div>
  );
}

export default function Home({ onAsk }) {
  const video = useLaunchVideo();
  const [play, setPlay] = useState(false);
  const addCompany = () => { sessionStorage.setItem("sg-open-add", "1"); location.hash = "#/changes"; };
  useEffect(() => { document.title = "SelfGraph Finance: ask an annual report, get the right number"; }, []);

  return (
    <ScrollArea className="h-full">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <DotGrid className="[mask-image:radial-gradient(ellipse_75%_55%_at_50%_0%,black,transparent)]" />
        <div className="relative mx-auto max-w-5xl px-5 pt-14 text-center sm:px-8 sm:pt-24">
          <h1 className="text-[2.5rem] font-semibold leading-[1.04] tracking-[-0.035em] text-zinc-50 sm:text-6xl lg:text-[4.4rem]">
            <BlurText text="Ask any annual report." className="block" />
            <span className="block text-zinc-500">
              <BlurText text="Get the right" start={0.3} />{" "}
              <span className="inline-block w-[3.95em] text-left"><RotatingText words={["number.", "year.", "page.", "proof."]} className="text-zinc-50" /></span>
            </span>
          </h1>
          <Reveal stagger={0.1}>
            <p data-r className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              Plain answers from company filings, each one with the page it came from.
            </p>
            <div data-r className="mx-auto mt-9 max-w-2xl text-left">
              <PlaceholdersAndVanishInput
                placeholders={START}
                onSubmit={(q) => q.trim() && onAsk(q.trim())}
                leading={<LuZap className="h-4 w-4" />}
                className="h-14 rounded-2xl border-white/[0.1] bg-panel/90 shadow-[0_10px_40px_-15px_rgba(0,0,0,0.8)] backdrop-blur"
              />
            </div>
            <div data-r className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <span className="mr-1 text-xs text-zinc-500">Try</span>
              {TRY.map(([l, q]) => (
                <button key={l} onClick={() => onAsk(q)} className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-white/[0.02] px-3.5 py-1.5 text-xs text-zinc-400 transition-colors hover:border-white/20 hover:bg-white/[0.05] hover:text-zinc-100">
                  {l}<LuArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
                </button>
              ))}
            </div>
            <div data-r className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Magnet><Button size="lg" asChild><a href="#/research">Start asking <LuArrowRight /></a></Button></Magnet>
              {video && (
                <button onClick={() => setPlay(true)} className="group flex items-center gap-3 rounded-full py-1 pl-1 pr-4 text-sm text-zinc-300 hover:text-zinc-50">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-panel transition-transform group-hover:scale-105"><LuPlay className="ml-0.5 h-4 w-4" /></span>
                  Watch the demo
                </button>
              )}
            </div>
          </Reveal>
        </div>
        <div className="relative mx-auto max-w-5xl px-5 pb-14 pt-12 sm:px-8 sm:pb-20 sm:pt-16">
          <Reveal><div data-r><ProductDemo /></div></Reveal>
        </div>
        {video && <VideoModal open={play} onClose={() => setPlay(false)} video={video} portrait={video.onlyPortrait} />}
      </section>

      {/* Coverage strip */}
      <section className="border-y border-line py-6">
        <div className="mb-4 text-center text-xs text-zinc-500">32 companies, 84 reports, ready to ask. Tap one.</div>
        <Companies onAsk={onAsk} />
      </section>

      {/* Launch video, on a MacBook */}
      {video && (
        <section id="video" className="scroll-mt-16 overflow-hidden border-b border-line bg-panel/40">
          <div className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
            <Title center>See it in action.</Title>
            <Macbook video={video} title={video.title} className="mt-8 sm:mt-10" />
          </div>
        </section>
      )}

      {/* Who it is for */}
      <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16">
        <Title sub="Tap a card to run its question.">Where people use it.</Title>
        <div className="mt-7"><Uses onAsk={onAsk} /></div>
      </section>

      {/* Accuracy */}
      <section className="mx-auto max-w-5xl px-5 pb-12 sm:px-8 sm:pb-16">
        <Title sub="Normal AI search often grabs the wrong year. SelfGraph checks the company, the year and the table first.">How accurate is it?</Title>
        <div className="mt-7"><Accuracy /></div>
      </section>

      {/* Close: try it, and the guided way through the site */}
      <section className="relative overflow-hidden border-t border-line">
        <DotGrid gap={22} />
        <div className="relative mx-auto max-w-5xl px-5 py-14 text-center sm:px-8 sm:py-20">
          <BlurText as="h2" text="Try it on a real report." className="text-3xl font-semibold tracking-tight text-zinc-50 sm:text-5xl" />
          <Reveal><p data-r className="mt-3 text-sm text-zinc-500">Free. No sign-up.</p></Reveal>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Magnet><Button size="lg" onClick={() => onAsk(START[0])}><LuZap /> Ask a question</Button></Magnet>
            <Button size="lg" variant="outline" onClick={addCompany}><LuPlus /> Add a company</Button>
          </div>
          <Reveal stagger={0.06} className="mt-10 grid gap-2 text-left sm:grid-cols-2 lg:grid-cols-4">
            {JOURNEY.map((j) => {
              const I = ICONS[j.key];
              return (
                <a key={j.key} data-r href={"#/" + j.key} className="group flex items-start gap-3 rounded-xl border border-line bg-canvas/80 p-4 backdrop-blur transition-colors hover:border-white/15">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-panel"><I className="h-4 w-4 text-zinc-300" /></span>
                  <span className="min-w-0">
                    <span className="block text-2xs text-zinc-500">Step {j.step}</span>
                    <span className="block text-sm font-medium text-zinc-100">{j.title}</span>
                    <span className="block text-xs text-zinc-500 group-hover:text-zinc-300">{SHORT[j.key]}</span>
                  </span>
                </a>
              );
            })}
          </Reveal>
          <a href={REPO} target="_blank" rel="noreferrer" className="mt-5 inline-flex items-center gap-1.5 text-xs text-zinc-500 hover:text-zinc-200">
            <LuTerminal className="h-3.5 w-3.5" /> For developers: rerun every number with make eval <LuArrowUpRight className="h-3 w-3" />
          </a>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto grid max-w-5xl gap-8 px-5 py-10 sm:grid-cols-4 sm:px-8">
          <div>
            <div className="text-sm font-semibold text-zinc-100">SelfGraph Finance</div>
            <p className="mt-2 text-2xs leading-relaxed text-zinc-500">
              Built on <a href={SELFGRAPH} target="_blank" rel="noreferrer" className="text-zinc-400 underline-offset-2 hover:text-zinc-100 hover:underline">SelfGraph</a> and{" "}
              <a href={HYDRADB} target="_blank" rel="noreferrer" className="text-zinc-400 underline-offset-2 hover:text-zinc-100 hover:underline">HydraDB</a>. Open source, Apache-2.0.
            </p>
          </div>
          {[
            ["Use it", [["Ask a question", "#/research"], ["What changed", "#/changes"], ["Add a company", null, addCompany]]],
            ["Check it", [["Results", "#/benchmark"], ["How it works", "#/method"]]],
            ["Developers", [["Source code", REPO, null, true], ["Benchmark harness", REPO + "/tree/main/benchmark", null, true], ["SelfGraph", SELFGRAPH, null, true]]],
          ].map(([h, links]) => (
            <div key={h}>
              <div className="text-xs font-medium text-zinc-300">{h}</div>
              <ul className="mt-3 space-y-2">
                {links.map(([l, href, fn, ext]) => (
                  <li key={l}>
                    {fn ? <button onClick={fn} className="text-xs text-zinc-500 hover:text-zinc-100">{l}</button>
                      : <a href={href} target={ext ? "_blank" : undefined} rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-zinc-100">{l}{ext && <LuArrowUpRight className="h-3 w-3" />}</a>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </footer>
    </ScrollArea>
  );
}
