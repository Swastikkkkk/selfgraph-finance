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
        <DotGrid />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-12 pt-10 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:pb-20 lg:pt-20">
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
                    Watch the demo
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
