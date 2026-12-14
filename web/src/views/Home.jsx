// Landing story for a first-time visitor: ask, the problem, the fix, the proof, then what else it does.
// Every example here is real: the Adobe answers come from the shipped graph, the wrong-year hits are
// FinanceBench question 00591 in data/benchmark.json, and the scores are the README results.
import { useEffect, useLayoutEffect, useRef } from "react";
import { BentoGrid, BentoGridItem } from "../components/aceternity/bento-grid.jsx";
import { GridBackground } from "../components/aceternity/background-grid.jsx";
import { HeroVideoDialog, VideoPlayer } from "../components/aceternity/hero-video-dialog.jsx";
import { HoverBorderGradient } from "../components/aceternity/hover-border-gradient.jsx";
import { Timeline } from "../components/aceternity/timeline.jsx";
import { JOURNEY } from "../lib/journey.js";
import { useLaunchVideo } from "../lib/media.js";
import gsap from "gsap";
import {
  LuArrowRight, LuBuilding2, LuCalendarDays, LuCheck, LuFileText, LuGithub, LuRotateCcw,
  LuSearch, LuSheet, LuWaypoints, LuX, LuZap, LuPlus, LuPlay, LuArrowDown, LuTerminal, LuArrowUpRight,
  LuMessageSquareText, LuHistory, LuChartColumn,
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

const SELFGRAPH = "https://github.com/hydra-db/selfgraph";
const ICONS = { research: LuMessageSquareText, changes: LuHistory, benchmark: LuChartColumn, method: LuWaypoints };

function Head({ kicker, title, line, id }) {
  return (
    <Reveal stagger={0.08} className="mx-auto max-w-2xl text-center">
      {kicker && <div data-r id={id} className="scroll-mt-20 text-2xs font-medium uppercase tracking-wider text-zinc-500">{kicker}</div>}
      <h2 data-r className="mt-2 text-2xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">{title}</h2>
      {line && <p data-r className="mx-auto mt-3 max-w-lg text-sm text-zinc-400 sm:text-base">{line}</p>}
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

function VideoThumb({ video }) {
  if (video.poster) return <img src={video.poster} alt="" className="aspect-video w-full object-cover" />;
  return (
    <div className="relative flex aspect-video w-full flex-col justify-end overflow-hidden bg-panel p-6 sm:p-10">
      <GridBackground dots />
      <div className="relative">
        <div className="text-2xs font-medium uppercase tracking-wider text-zinc-500">Launch video</div>
        <div className="mt-2 text-2xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">Ask a question.<br />Get the right number.</div>
        <div className="mt-2 text-sm text-zinc-400">SelfGraph Finance in about 50 seconds</div>
      </div>
    </div>
  );
}

export default function Home({ onAsk }) {
  const video = useLaunchVideo();
  const addCompany = () => { sessionStorage.setItem("sg-open-add", "1"); location.hash = "#/changes"; };
  const jump = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  useEffect(() => { document.title = "SelfGraph Finance: ask an annual report, get the right number"; }, []);

  const STORY = [
    { id: "problem", kicker: "The problem", title: "Normal AI search grabs the wrong year.", line: "Reports from different years look almost the same.", content: <WrongYear /> },
    { id: "fix", kicker: "The fix", title: "Narrow down first, like an analyst.", line: "Then search only the pages that matter.", content: <Steps /> },
    { id: "proof", kicker: "The proof", title: "It gets more answers right.", line: "Same questions, same reports, same model for every system.", content: <Proof /> },
    { id: "bonus", kicker: "Bonus", title: "Companies fix old numbers. You see both.", line: "A later report can restate a figure. Both versions are kept.", content: <Corrected /> },
  ];

  return (
    <ScrollArea className="h-full">
      {/* 1. Hero: what it is and the one thing to do */}
      <section className="relative">
        <GridBackground />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-10 pt-12 sm:px-8 lg:min-h-[calc(100vh-48px)] lg:grid-cols-[1.1fr_1fr] lg:py-10">
          <Reveal stagger={0.1}>
            <div data-r>
              <HoverBorderGradient as="button" onClick={() => jump("what")} className="px-3 py-1 text-2xs text-zinc-300">
                Built on SelfGraph and HydraDB <LuArrowDown className="h-3 w-3" />
              </HoverBorderGradient>
            </div>
            <h1 data-r className="mt-5 text-4xl font-semibold leading-[1.06] tracking-tight text-zinc-50 sm:text-5xl xl:text-[3.6rem]">Ask a question.<br />Get the right number.</h1>
            <p data-r className="mt-4 max-w-md text-base text-zinc-400">Research US company annual reports and see the exact page every answer came from.</p>
            <div data-r className="mt-7 max-w-xl">
              <PlaceholdersAndVanishInput placeholders={START} onSubmit={(q) => q.trim() && onAsk(q.trim())} leading={<LuZap className="h-4 w-4" />} />
            </div>
            <div data-r className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-2xs text-zinc-600">Try</span>
              {TRY.map(([l, q]) => (
                <button key={l} onClick={() => onAsk(q)} className="rounded-full border border-line bg-canvas/60 px-3 py-1 text-xs text-zinc-400 hover:border-white/20 hover:text-zinc-100">{l}</button>
              ))}
            </div>
            <div data-r className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild><a href="#/research">Start with step 1 <LuArrowRight /></a></Button>
              {video
                ? <Button variant="outline" onClick={() => jump("video")}><LuPlay /> Watch the video</Button>
                : <Button variant="outline" onClick={() => jump("path")}>Take the tour <LuArrowDown /></Button>}
            </div>
          </Reveal>
          <PathDemo />
        </div>
        <button onClick={() => jump("what")} className="relative mx-auto mb-6 hidden items-center gap-1.5 text-2xs text-zinc-600 hover:text-zinc-300 lg:flex">
          Scroll for the tour <LuArrowDown className="h-3 w-3" />
        </button>
      </section>

      {/* 2. What this is, in three lines */}
      <section className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
        <Head id="what" kicker="In one minute" title="What is SelfGraph Finance?" />
        <Reveal stagger={0.1} className="mt-10 grid gap-3 md:grid-cols-3">
          {[
            [LuFileText, "What it is", "A research tool for SEC annual reports. 84 reports from 32 companies are loaded, and you can add any US company by ticker."],
            [LuSearch, "What it does", "It answers questions about a company's numbers and shows the path it took: company, year, table, page."],
            [LuCheck, "Why trust it", "Every answer cites a page you can open. On 150 analyst questions it gets 61% right, normal AI search gets 35%."],
          ].map(([I, t, d]) => (
            <div key={t} data-r className="rounded-2xl border border-line bg-panel p-5">
              <I className="h-5 w-5 text-zinc-300" />
              <div className="mt-4 text-sm font-semibold text-zinc-50">{t}</div>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">{d}</p>
            </div>
          ))}
        </Reveal>
      </section>

      {/* 3. The guided path: four steps, each a page */}
      <section className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
        <Head id="path" kicker="Your path" title="Four steps, from a question to the code." line="Start at step 1, or jump to what you need. Every page tells you what it is for and where to go next." />
        <Reveal stagger={0.08} className="mt-10">
          <BentoGrid>
            {JOURNEY.map((j) => {
              const M = MINI[j.key];
              return (
                <div key={j.key} data-r className={SPAN[j.key]}>
                  <BentoGridItem className="h-full" href={"#/" + j.key} icon={ICONS[j.key]} step={`Step ${j.step}`} title={j.title} description={j.purpose} header={<M />} />
                </div>
              );
            })}
            <div data-r className="md:col-span-2">
              <BentoGridItem className="h-full" href="#/changes" onClick={(e) => { e.preventDefault(); addCompany(); }} icon={LuPlus} title="Add your own company"
                description="Type a ticker or upload an annual report PDF. Its graph is built in seconds, then you can ask about it."
                header={<div className="flex flex-1 items-center gap-2 rounded-xl border border-line bg-canvas p-4"><span className="rounded-md border border-line px-2 py-1 font-mono text-xs text-zinc-300">NVDA</span><LuArrowRight className="h-3.5 w-3.5 text-zinc-600" /><span className="text-2xs text-zinc-500">2 reports, 36 numbers, about 4 seconds</span></div>} />
            </div>
            <div data-r className="md:col-span-1">
              <BentoGridItem className="h-full" href={REPO} external icon={LuTerminal} title="For developers"
                description="Open source. The benchmark reruns every number with make eval."
                header={<div className="flex flex-1 items-center rounded-xl border border-line bg-canvas p-4 font-mono text-xs text-zinc-400"><span className="text-zinc-600">$</span>&nbsp;make eval</div>} />
            </div>
          </BentoGrid>
        </Reveal>
      </section>

      {/* 4. Launch video, shown once a file or link is set in lib/media.js */}
      {video && (
        <section className="mx-auto max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
          <Head id="video" kicker="Watch" title="See it in under a minute." line="The whole product in 51 seconds, recorded from this site." />
          {video.onlyPortrait ? (
            <Reveal stagger={0.1} className="mt-10 grid items-center gap-10 md:grid-cols-[1fr_auto]">
              <div data-r className="order-2 md:order-1">
                <ol className="space-y-3">
                  {[
                    ["Ask", "A question goes in, the right number comes out with its page."],
                    ["The wrong-year problem", "Why normal AI search picks an old report, and how the graph avoids it."],
                    ["The proof", "61% of answers right on 150 analyst questions, against 35%."],
                    ["What changed", "Numbers a company corrected later, with both versions kept."],
                    ["Any US company", "Type a ticker and its graph is built in seconds."],
                  ].map(([t, d], i) => (
                    <li key={t} className="flex gap-3 rounded-xl border border-line bg-panel p-4">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line text-2xs tabular-nums text-zinc-400">{i + 1}</span>
                      <div><div className="text-sm font-medium text-zinc-100">{t}</div><div className="mt-0.5 text-xs text-zinc-400">{d}</div></div>
                    </li>
                  ))}
                </ol>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button asChild><a href="#/research">Try it yourself <LuArrowRight /></a></Button>
                  <Button variant="outline" asChild><a href={video.src} download>Download the video</a></Button>
                </div>
              </div>
              <div data-r className="order-1 mx-auto w-full max-w-[340px] md:order-2">
                <HeroVideoDialog video={video} portrait label="Play the launch video"
                  thumbnail={<img src={video.poster || ""} alt="Launch video: Ask a question. Get the right number." className="aspect-[9/16] w-full object-cover" />} />
              </div>
            </Reveal>
          ) : (
            <Reveal className="mt-10">
              <div data-r><HeroVideoDialog video={video} thumbnail={<VideoThumb video={video} />} label="Play the launch video" /></div>
              {video.portrait && <p data-r className="mt-3 text-center text-2xs text-zinc-500">On a phone? <a href={video.portrait} className="text-zinc-300 hover:text-zinc-50">Open the vertical version</a></p>}
            </Reveal>
          )}
        </section>
      )}

      {/* 5. The story, with a line that fills as you read */}
      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 sm:py-20">
        <Head kicker="Why it works" title="The story in four parts." line="Each part links to the page where you can check it yourself." />
        <div className="mt-12"><Timeline data={STORY} /></div>
      </section>

      {/* 6. Close: one clear next step */}
      <section className="relative overflow-hidden border-t border-line">
        <GridBackground dots />
        <Reveal stagger={0.1} className="relative mx-auto max-w-2xl px-5 py-20 text-center sm:px-8">
          <h2 data-r className="text-2xl font-semibold tracking-tight text-zinc-50 sm:text-4xl">Try it on a real report.</h2>
          <p data-r className="mt-3 text-sm text-zinc-400">No sign-up and no key. Search runs in your browser.</p>
          <div data-r className="mt-7 flex flex-wrap justify-center gap-3">
            <Button onClick={() => onAsk(START[0])}><LuZap /> Ask a question</Button>
            <Button variant="outline" onClick={addCompany}><LuPlus /> Add a company</Button>
          </div>
        </Reveal>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto grid max-w-5xl gap-8 px-5 py-10 sm:grid-cols-4 sm:px-8">
          <div>
            <div className="text-sm font-semibold text-zinc-100">SelfGraph Finance</div>
            <p className="mt-2 text-2xs leading-relaxed text-zinc-500">Built on SelfGraph and HydraDB for Prove It. Apache-2.0.</p>
          </div>
          {[
            ["Use it", [["1. Ask a question", "#/research"], ["2. See what changed", "#/changes"], ["Add a company", null, addCompany]]],
            ["Check it", [["3. Results", "#/benchmark"], ["4. How it works", "#/method"]]],
            ["Developers", [["Source code", REPO, null, true], ["Benchmark harness", REPO + "/tree/main/benchmark", null, true], ["SelfGraph", SELFGRAPH, null, true]]],
          ].map(([h, links]) => (
            <div key={h}>
              <div className="text-2xs font-medium uppercase tracking-wider text-zinc-500">{h}</div>
              <ul className="mt-3 space-y-2">
                {links.map(([l, href, fn, ext]) => (
                  <li key={l}>
                    {fn ? <button onClick={fn} className="text-xs text-zinc-400 hover:text-zinc-100">{l}</button>
                      : <a href={href} target={ext ? "_blank" : undefined} rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-zinc-100">{l}{ext && <LuArrowUpRight className="h-3 w-3" />}</a>}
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
