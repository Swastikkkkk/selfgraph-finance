// Landing page: what it is, who it is for, how accurate it is, then a guided way in.
// Every example is real: the Adobe answers come from the shipped graph, the wrong-year hits are FinanceBench
// question 00591 in data/benchmark.json, the scores are the README results, and the use-case questions are
// benchmark questions.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BentoGrid, BentoGridItem } from "../components/aceternity/bento-grid.jsx";
import { GridBackground } from "../components/aceternity/background-grid.jsx";
import { HeroVideoDialog, VideoModal } from "../components/aceternity/hero-video-dialog.jsx";
import { PlaceholdersAndVanishInput } from "../components/aceternity/placeholders-and-vanish-input.jsx";
import BlurText from "../components/reactbits/BlurText.jsx";
import RotatingText from "../components/reactbits/RotatingText.jsx";
import SpotlightCard from "../components/reactbits/SpotlightCard.jsx";
import LogoLoop from "../components/reactbits/LogoLoop.jsx";
import Magnet from "../components/reactbits/Magnet.jsx";
import WordReveal from "../components/reactbits/WordReveal.jsx";
import DotGrid from "../components/reactbits/DotGrid.jsx";
import Ring from "../components/reactbits/Ring.jsx";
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


// Small pictures for the path cards, so each tile shows what you will find behind it.
function MiniAsk() {
  return (
    <div className="flex flex-1 flex-col justify-center gap-2 rounded-xl border border-line bg-canvas p-4">
      <div className="w-fit max-w-full truncate rounded-full border border-line px-3 py-1 text-xs text-zinc-300">What was 3M's capital expenditure in FY2018?</div>
      <div className="flex flex-wrap items-center gap-1.5 text-2xs text-zinc-500">
        {["3M", "2018 annual report", "Cash flow statement", "Page 60"].map((t, i) => (
          <span key={t} className="flex items-center gap-1.5">{i > 0 && <LuArrowRight className="h-3 w-3 text-zinc-700" />}<span className={cn("rounded-md border px-1.5 py-0.5", i === 3 ? "border-[#0a84ff]/40 text-zinc-200" : "border-line")}>{t}</span></span>
        ))}
      </div>
    </div>
  );
}
function MiniChange() {
  return (
    <div className="flex flex-1 flex-col justify-center rounded-xl border border-line bg-canvas p-4">
      <div className="text-2xs text-zinc-500">Amazon, operating cash flow FY2017</div>
      <div className="mt-2 flex items-center gap-2 tabular-nums">
        <span className="text-sm text-zinc-500 line-through">$18,434M</span><LuArrowRight className="h-3.5 w-3.5 text-[#0a84ff]" /><span className="text-sm font-semibold text-zinc-100">$18,365M</span>
      </div>
    </div>
  );
}
function MiniBars() {
  return (
    <div className="flex flex-1 flex-col justify-center gap-2 rounded-xl border border-line bg-canvas p-4">
      {[["SelfGraph", 61, true], ["Vector", 35], ["Keyword", 18]].map(([n, v, m]) => (
        <div key={n} className="grid grid-cols-[64px_1fr_32px] items-center gap-2 text-2xs">
          <span className={m ? "text-zinc-200" : "text-zinc-500"}>{n}</span>
          <div className="h-2 rounded-full bg-white/[0.05]"><div className={cn("h-2 rounded-full transition-all duration-500 group-hover/bento:opacity-100", m ? "bg-[#0a84ff]" : "bg-zinc-700")} style={{ width: v + "%" }} /></div>
          <span className="text-right tabular-nums text-zinc-400">{v}%</span>
        </div>
      ))}
    </div>
  );
}
function MiniGraph() {
  const n = ["Company", "Filing", "Statement", "Page"];
  return (
    <div className="flex flex-1 items-center justify-between gap-1 rounded-xl border border-line bg-canvas p-4">
      {n.map((t, i) => (
        <div key={t} className="flex flex-1 items-center gap-1">
          <span className={cn("rounded-md border px-2 py-1 text-2xs", i === 3 ? "border-[#0a84ff]/40 text-zinc-100" : "border-line text-zinc-400")}>{t}</span>
          {i < n.length - 1 && <span className="h-px flex-1 bg-zinc-700" />}
        </div>
      ))}
    </div>
  );
}
const MINI = { research: MiniAsk, changes: MiniChange, benchmark: MiniBars, method: MiniGraph };
const SPAN = { research: "md:col-span-2", changes: "md:col-span-1", benchmark: "md:col-span-1", method: "md:col-span-2" };


const SELFGRAPH = "https://github.com/hydra-db/selfgraph";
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
    <Reveal stagger={0.06} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {USES.map((u) => (
        <div key={u.t} data-r>
          <SpotlightCard as="button" onClick={() => (u.href ? (location.hash = u.href) : onAsk(u.q))}
            className="h-full w-full p-5 text-left transition-colors hover:border-white/15">
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-canvas"><u.i className="h-5 w-5 text-zinc-200" /></span>
              <LuArrowUpRight className="h-4 w-4 text-zinc-600 transition-all group-hover/spot:-translate-y-0.5 group-hover/spot:translate-x-0.5 group-hover/spot:text-zinc-200" />
            </div>
            <div className="mt-5 text-[15px] font-medium text-zinc-50">{u.t}</div>
            <div className="mt-2 text-[13px] leading-snug text-zinc-500 group-hover/spot:text-zinc-300">"{u.q}"</div>
          </SpotlightCard>
        </div>
      ))}
    </Reveal>
  );
}

// Accuracy at a glance: three rings, then the head-to-head.
const RINGS = [
  { v: 61, t: "answers right", s: "150 analyst questions", main: true },
  { v: 90, t: "right report first", s: "normal AI search: 45%" },
  { v: 100, t: "on 336 new questions", s: "right report, never tuned on" },
];
const VERSUS = [["SelfGraph", 61, true], ["Normal AI search", 35], ["Keyword search", 18]];

function Accuracy() {
  const show = (tl, el) => tl.fromTo(el.querySelectorAll("[data-bar]"), { scaleX: 0 }, { scaleX: 1, duration: 1, ease: "power3.out", stagger: 0.12, transformOrigin: "left center" }, 0.2);
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-3">
        {RINGS.map((r, k) => (
          <SpotlightCard key={r.t} className="flex flex-col items-center px-5 py-7 text-center">
            <Ring value={r.v} main={r.main} delay={k * 0.15} />
            <div className="mt-4 text-sm font-medium text-zinc-100">{r.t}</div>
            <div className="mt-1 text-xs text-zinc-500">{r.s}</div>
          </SpotlightCard>
        ))}
      </div>
      <Reveal onShow={show} className="mt-4 rounded-2xl border border-line bg-panel p-5 sm:p-6">
        <div data-r className="mb-4 flex items-center justify-between gap-3 text-xs">
          <span className="text-zinc-400">Answers right, same model for all</span>
          <a href="#/benchmark" className="inline-flex items-center gap-1 text-zinc-300 hover:text-zinc-50">Full results <LuArrowRight className="h-3 w-3" /></a>
        </div>
        <div data-r className="space-y-2.5">
          {VERSUS.map(([n, v, main]) => (
            <div key={n} className="grid grid-cols-[112px_1fr_40px] items-center gap-3 sm:grid-cols-[150px_1fr_48px]">
              <span className={cn("text-xs", main ? "font-medium text-zinc-50" : "text-zinc-500")}>{n}</span>
              <div className="h-3 rounded-full bg-white/[0.04]"><div data-bar className={cn("h-3 rounded-full", main ? "bg-[#0a84ff]" : "bg-zinc-700")} style={{ width: `${v}%` }} /></div>
              <span className={cn("text-right text-sm tabular-nums", main ? "font-semibold text-zinc-50" : "text-zinc-500")}>{v}%</span>
            </div>
          ))}
        </div>
      </Reveal>
    </div>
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
        <DotGrid />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-12 pt-12 sm:px-8 lg:min-h-[calc(100vh-48px)] lg:grid-cols-[1.1fr_1fr] lg:py-10">
          <div>
            <Reveal><div data-r className="flex items-center gap-2 text-xs text-zinc-500">
              <span className="h-1.5 w-1.5 rounded-full bg-[#0a84ff]" /> Open source research for SEC annual reports
            </div></Reveal>
            <h1 className="mt-5 text-[2.5rem] font-semibold leading-[1.05] tracking-tight text-zinc-50 sm:text-5xl xl:text-[3.6rem]">
              <BlurText text="Ask any annual report." className="block" />
              <span className="block text-zinc-500">
                <BlurText text="Get the right" start={0.3} />{" "}
                <RotatingText words={["number.", "year.", "page.", "proof."]} className="text-zinc-50" />
              </span>
            </h1>
            <Reveal stagger={0.1}>
              <div data-r className="mt-8 max-w-xl">
                <PlaceholdersAndVanishInput placeholders={START} onSubmit={(q) => q.trim() && onAsk(q.trim())} leading={<LuZap className="h-4 w-4" />} />
              </div>
              <div data-r className="mt-3 flex flex-wrap items-center gap-2">
                {TRY.map(([l, q]) => (
                  <button key={l} onClick={() => onAsk(q)} className="rounded-full border border-line bg-canvas/70 px-3 py-1 text-xs text-zinc-400 backdrop-blur hover:border-white/20 hover:text-zinc-100">{l}</button>
                ))}
              </div>
              <div data-r className="mt-8 flex flex-wrap items-center gap-3">
                <Magnet><Button size="lg" asChild><a href="#/research">Start asking <LuArrowRight /></a></Button></Magnet>
                {video && (
                  <button onClick={() => setPlay(true)} className="group flex items-center gap-3 rounded-full py-1 pl-1 pr-4 text-sm text-zinc-300 hover:text-zinc-50">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-panel transition-transform group-hover:scale-105"><LuPlay className="ml-0.5 h-4 w-4" /></span>
                    Watch, 51 seconds
                  </button>
                )}
              </div>
            </Reveal>
          </div>
          <PathDemo />
        </div>
        {video && <VideoModal open={play} onClose={() => setPlay(false)} video={video} portrait={video.onlyPortrait} />}
      </section>

      {/* Coverage strip */}
      <section className="border-y border-line py-8">
        <div className="mb-5 text-center text-xs text-zinc-500">32 companies, 84 reports, ready to ask. Tap one.</div>
        <Companies onAsk={onAsk} />
      </section>

      {/* Who it is for */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28">
        <Title sub="Tap a card to run its question.">Where people use it.</Title>
        <div className="mt-10"><Uses onAsk={onAsk} /></div>
      </section>

      {/* The problem, in one line and one picture */}
      <section className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-24">
        <WordReveal className="mx-auto max-w-3xl text-center text-2xl font-semibold leading-snug tracking-tight text-zinc-500 sm:text-4xl"
          text="Annual reports from different years look *almost *the *same. Normal AI search grabs the *wrong *year. SelfGraph checks the *company, the *year and the *table first." />
        <div className="mt-12"><WrongYear /></div>
      </section>

      {/* Accuracy */}
      <section className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-24">
        <Title sub="FinanceBench, no GPU, no paid model.">How accurate is it?</Title>
        <div className="mt-10"><Accuracy /></div>
      </section>

      {/* Launch video */}
      {video && (
        <section id="video" className="scroll-mt-16 border-y border-line bg-panel/40">
          <div className="mx-auto grid max-w-5xl items-center gap-10 px-5 py-16 sm:px-8 sm:py-20 md:grid-cols-[1fr_auto]">
            <div className="order-2 md:order-1">
              <Title sub="With voiceover. Recorded from this site.">See it in 51 seconds.</Title>
              <Reveal stagger={0.05} className="mt-7 flex flex-wrap gap-2">
                {["Ask", "Wrong year", "61% vs 35%", "Corrections", "Any ticker", "The page"].map((t, i) => (
                  <span key={t} data-r className="flex items-center gap-2 rounded-full border border-line bg-canvas px-3 py-1.5 text-xs text-zinc-300">
                    <span className="tabular-nums text-zinc-600">{i + 1}</span>{t}
                  </span>
                ))}
              </Reveal>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild><a href="#/research">Try it yourself <LuArrowRight /></a></Button>
                <Button variant="outline" asChild><a href={video.src} download>Download</a></Button>
              </div>
            </div>
            <div className="order-1 mx-auto w-full max-w-[300px] md:order-2">
              <HeroVideoDialog video={video} portrait={video.onlyPortrait} label="Play the launch video"
                thumbnail={<img src={video.poster || ""} alt="Launch video: Ask a question. Get the right number." className={cn("w-full object-cover", video.onlyPortrait ? "aspect-[9/16]" : "aspect-video")} />} />
            </div>
          </div>
        </section>
      )}

      {/* Bonus: corrections */}
      <section className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-24">
        <Title center sub="A later report can change an old number. You see both.">Companies fix their numbers.</Title>
        <div className="mt-10"><Corrected /></div>
      </section>

      {/* Guided way in */}
      <section className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-24">
        <Title sub="Every page shows the next step.">Four steps, in order.</Title>
        <Reveal stagger={0.08} className="mt-10">
          <BentoGrid>
            {JOURNEY.map((j) => {
              const M = MINI[j.key];
              return (
                <div key={j.key} data-r className={SPAN[j.key]}>
                  <BentoGridItem className="h-full" href={"#/" + j.key} icon={ICONS[j.key]} step={`Step ${j.step}`} title={j.title} description={SHORT[j.key]} header={<M />} />
                </div>
              );
            })}
            <div data-r className="md:col-span-2">
              <BentoGridItem className="h-full" href="#/changes" onClick={(e) => { e.preventDefault(); addCompany(); }} icon={LuPlus} title="Add your own company"
                description="Type a ticker. Ready in seconds."
                header={<div className="flex flex-1 items-center gap-2 rounded-xl border border-line bg-canvas p-4"><span className="rounded-md border border-line px-2 py-1 font-mono text-xs text-zinc-300">NVDA</span><LuArrowRight className="h-3.5 w-3.5 text-zinc-600" /><span className="text-2xs text-zinc-500">2 reports, 36 numbers, about 4 seconds</span></div>} />
            </div>
            <div data-r className="md:col-span-1">
              <BentoGridItem className="h-full" href={REPO} external icon={LuTerminal} title="For developers"
                description="Rerun every number."
                header={<div className="flex flex-1 items-center rounded-xl border border-line bg-canvas p-4 font-mono text-xs text-zinc-400"><span className="text-zinc-600">$</span>&nbsp;make eval</div>} />
            </div>
          </BentoGrid>
        </Reveal>
      </section>

      {/* Close */}
      <section className="relative overflow-hidden border-t border-line">
        <DotGrid gap={22} />
        <div className="relative mx-auto max-w-2xl px-5 py-24 text-center sm:px-8">
          <BlurText as="h2" text="Try it on a real report." className="text-3xl font-semibold tracking-tight text-zinc-50 sm:text-5xl" />
          <Reveal><p data-r className="mt-4 text-sm text-zinc-500">No sign-up. No key. Runs in your browser.</p></Reveal>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Magnet><Button size="lg" onClick={() => onAsk(START[0])}><LuZap /> Ask a question</Button></Magnet>
            <Button size="lg" variant="outline" onClick={addCompany}><LuPlus /> Add a company</Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto grid max-w-5xl gap-8 px-5 py-10 sm:grid-cols-4 sm:px-8">
          <div>
            <div className="text-sm font-semibold text-zinc-100">SelfGraph Finance</div>
            <p className="mt-2 text-2xs leading-relaxed text-zinc-500">Built on SelfGraph for HydraDB Prove It. Apache-2.0.</p>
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
