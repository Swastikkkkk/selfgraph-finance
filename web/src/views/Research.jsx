import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { LuCornerDownRight, LuLoaderCircle, LuQuote, LuSparkles, LuWaypoints, LuX, LuZap, LuShieldCheck, LuFileText, LuClock, LuArrowLeft } from "react-icons/lu";
import { PlaceholdersAndVanishInput } from "../components/aceternity/placeholders-and-vanish-input.jsx";
import { TextGenerateEffect } from "../components/aceternity/text-generate-effect.jsx";
import AnimatedContent from "../components/reactbits/AnimatedContent.jsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs.jsx";
import { Button } from "../components/ui/button.jsx";
import { Input } from "../components/ui/input.jsx";
import { ScrollArea } from "../components/ui/scroll-area.jsx";
import { More } from "../components/ui/more.jsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip.jsx";
import { loadFiling } from "../lib/data.js";
import { retrieve, expand } from "../lib/retrieval.js";
import { keyLines, highlight, writeAnswer, loadSettings, saveSettings, PROVIDERS } from "../lib/answer.js";
import { START, snippet, whyLabel } from "../lib/present.js";
import { cn } from "../lib/utils.js";
import { checkCitations } from "../lib/facts.js";
import GraphFacts from "./GraphFacts.jsx";
import RouteGraph from "./RouteGraph.jsx";
import Flow from "./Flow.jsx";
import BlurText from "../components/reactbits/BlurText.jsx";
import Viewer from "./Viewer.jsx";
import Finding from "./Finding.jsx";

const PLACEHOLDERS = [
  "What was Netflix's operating margin in FY2017?",
  "Which segment grew fastest for Johnson & Johnson in 2022?",
  "How much did Boeing spend on R&D in FY2018?",
  "What are Pepsico's main geographies?",
  "Is Adobe's free cash flow growing?",
];

function Section({ title, n, icon: I, right, children, className }) {
  return (
    <section className={cn("pt-1", className)}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-medium text-zinc-200">
          {n && <span className="flex h-5 w-5 items-center justify-center rounded-full border border-line text-[10px] tabular-nums text-zinc-400">{n}</span>}
          {I && <I className="h-3.5 w-3.5 text-zinc-500" />}{title}
        </h2>
        {right}
      </div>
      {children}
    </section>
  );
}

function Answer({ res, pages, onSelect }) {
  const [settings, setSettings] = useState(loadSettings);
  const [state, setState] = useState({ busy: false, text: "", err: "" });
  const lines = useMemo(() => keyLines(res.question, pages), [res, pages]);
  useEffect(() => setState({ busy: false, text: "", err: "" }), [res]);
  const set = (patch) => { const s = { ...settings, ...patch }; setSettings(s); saveSettings(s); };
  async function go() {
    setState({ busy: true, text: "", err: "" });
    try { setState({ busy: false, text: await writeAnswer(res.question, pages.slice(0, 4), settings), err: "" }); }
    catch (e) { setState({ busy: false, text: "", err: String(e.message || e) }); }
  }
  const terms = expand(res.question);
  return (
    <Tabs defaultValue="lines">
      <Section n={3} title="What the page says" right={
        <TabsList>
          <TabsTrigger value="lines"><LuQuote /> Quotes</TabsTrigger>
          <TabsTrigger value="model"><LuSparkles /> Your AI</TabsTrigger>
        </TabsList>
      }>
        <TabsContent value="lines">
          {lines.length ? (
            <>
              <KeyLines lines={lines.slice(0, 2)} res={res} terms={terms} onSelect={onSelect} />
              {lines.length > 2 && <More label={`${lines.length - 2} more lines`} className="mt-2"><KeyLines lines={lines.slice(2)} res={res} terms={terms} onSelect={onSelect} className="mt-2.5" /></More>}
            </>
          ) : <p className="text-sm text-zinc-500">No matching lines. Open a page below.</p>}
        </TabsContent>
        <TabsContent value="model" className="space-y-3">
          <p className="text-xs text-zinc-400">Any OpenAI-compatible model writes it from the top 4 pages. Your key stays in this browser.</p>
          <div className="grid gap-2 sm:grid-cols-3">
            <label className="text-2xs text-zinc-500">Provider
              <select value={settings.provider} onChange={(e) => set({ provider: e.target.value, base: PROVIDERS[e.target.value].base, model: PROVIDERS[e.target.value].model })}
                className="mt-1 h-8 w-full rounded-md border border-line bg-panel px-2 text-xs text-zinc-100">{Object.entries(PROVIDERS).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}</select>
            </label>
            <label className="text-2xs text-zinc-500">Model<Input className="mt-1 text-xs" value={settings.model} onChange={(e) => set({ model: e.target.value })} /></label>
            <label className="text-2xs text-zinc-500">API key<Input className="mt-1 text-xs" type="password" value={settings.key} placeholder={PROVIDERS[settings.provider]?.needsKey ? "Your key" : "Not needed"} onChange={(e) => set({ key: e.target.value })} /></label>
          </div>
          {settings.provider === "custom" && <label className="block text-2xs text-zinc-500">Base URL<Input className="mt-1 text-xs" value={settings.base} placeholder="https://.../v1" onChange={(e) => set({ base: e.target.value })} /></label>}
          <Button size="sm" onClick={go} disabled={state.busy || !settings.model || !settings.base}>
            {state.busy ? <LuLoaderCircle className="animate-spin" /> : <LuSparkles />} Write the answer
          </Button>
          {state.err && <p className="rounded-md border border-line p-3 text-xs text-zinc-400">The model call failed: {state.err}</p>}
          {state.text && <div className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-zinc-200"><TextGenerateEffect words={state.text} /></div>}
          {state.text && <CitationCheck answer={state.text} pages={pages.slice(0, 4)} onSelect={onSelect} />}
        </TabsContent>
      </Section>
    </Tabs>
  );
}

function KeyLines({ lines, res, terms, onSelect, className }) {
  return (
    <ol className={cn("space-y-2.5", className)}>
      {lines.map((l, i) => (
        <li key={res.question + l.page + i} className="flex gap-3 text-[13.5px] leading-relaxed text-zinc-300">
          <span className="mt-[3px] h-4 w-0.5 shrink-0 rounded bg-[#0a84ff]/70" />
          <div className="min-w-0">
            <TextGenerateEffect parts={highlight(l.text, terms)} />{" "}
            <button onClick={() => onSelect({ doc: l.doc, page: l.page })} className="ml-0.5 inline-flex translate-y-[-1px] items-center rounded bg-white/[0.06] px-1.5 py-px align-middle font-mono text-[10.5px] text-zinc-300 hover:bg-accent-soft hover:text-[#5aaeff]">p.{l.page + 1}</button>
          </div>
        </li>
      ))}
    </ol>
  );
}

function CitationCheck({ answer, pages, onSelect }) {
  const c = useMemo(() => checkCitations(answer, pages), [answer, pages]);
  const n = c.found.length + c.missing.length;
  if (!n && !c.badCites.length) return null;
  return (
    <div className="rounded-lg border border-line p-3 text-xs">
      <div className="flex items-center gap-1.5 text-zinc-200"><LuShieldCheck className="h-3.5 w-3.5 text-accent" /> Checked against the pages: {c.found.length} of {n} numbers appear on them</div>
      {c.found.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{c.found.map((x) => (
        <button key={x.raw} onClick={() => onSelect({ doc: x.doc, page: x.page })} className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10.5px] text-zinc-300 hover:text-[#5aaeff]">{x.raw} · p.{x.page + 1}</button>
      ))}</div>}
      {c.missing.length > 0 && <p className="mt-2 text-zinc-500">Not on the pages: {c.missing.map((x) => x.raw).join(", ")}. These may be the model's own calculations; check them.</p>}
      {c.badCites.length > 0 && <p className="mt-1 text-zinc-500">The answer cites pages it was not given: {c.badCites.map((p) => "p." + (p + 1)).join(", ")}.</p>}
    </div>
  );
}

function Evidence({ res, catalog, selected, onSelect }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current) return;
    const t = gsap.fromTo(ref.current.querySelectorAll("[data-row]"), { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.3, stagger: 0.05, delay: 1.1, ease: "power2.out" });
    return () => t.kill();
  }, [res]);
  return (
    <Section n={4} title="Every page it used">
      <div ref={ref} className="flex flex-wrap gap-2">
        {res.ranked.slice(0, 5).map((h, i) => {
          const f = catalog.filings.find((x) => x.doc === h.doc);
          const w = whyLabel(h.why);
          const on = selected && selected.doc === h.doc && selected.page === h.page;
          const text = res.filings[h.doc].pages[h.page] || "";
          return (
            <Tooltip key={h.doc + h.page}>
              <TooltipTrigger asChild>
                <button data-row onClick={() => onSelect({ doc: h.doc, page: h.page })}
                  className={cn("flex items-center gap-2 rounded-lg border px-3 py-2 text-left transition-colors", on ? "border-[#0a84ff]/60 bg-accent-soft/60" : "border-line hover:bg-white/[0.03]")}>
                  <span className={cn("font-mono text-[11px]", on ? "text-[#5aaeff]" : "text-zinc-500")}>#{i + 1}</span>
                  <LuFileText className="h-3.5 w-3.5 text-zinc-500" />
                  <span className="text-xs text-zinc-100">{f?.short || f?.name || h.doc} · p.{h.page + 1}</span>
                  {w.kind !== "passage" && <span className="h-1.5 w-1.5 rounded-full bg-[#0a84ff]" />}
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-[320px] leading-relaxed">
                <div className="mb-1 text-2xs text-zinc-500">{w.text}</div>
                {snippet(text, res.question, 200)}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </Section>
  );
}

export default function Research({ catalog, bench, scope, onScope, pending, onPendingDone }) {
  const [res, setRes] = useState(null);
  const [mode, setMode] = useState("ask"); // ask | finding | result
  const [asking, setAsking] = useState("");
  const [err, setErr] = useState("");
  const [selected, setSelected] = useState(null);
  const [mobileViewer, setMobileViewer] = useState(false);
  const scroller = useRef(null);

  const scopeMeta = catalog?.filings.find((f) => f.doc === scope);
  const examples = useMemo(() => {
    if (!scope) return START;
    const own = bench.filter((q) => q.doc === scope).map((q) => q.q.split(/(?<=\?)\s/)[0]);
    return own.length ? own.slice(0, 4) : ["What was total revenue in this period?", "What are the main risk factors?"];
  }, [scope, bench]);

  const toTop = () => scroller.current?.querySelector("[data-radix-scroll-area-viewport]")?.scrollTo({ top: 0 });
  async function ask(q) {
    if (!catalog || !q.trim() || mode === "finding") return;
    setErr(""); setRes(null); setSelected(null); setAsking(q); setMode("finding"); toTop();
    try {
      const r = await retrieve(q, catalog, loadFiling, { forceDoc: scope || null });
      setRes({ ...r, question: q });
      setSelected(r.ranked[0] ? { doc: r.ranked[0].doc, page: r.ranked[0].page } : null);
    } catch (e) { setErr(String(e.message || e)); setMode("ask"); }
  }
  const back = () => { setMode("ask"); setMobileViewer(false); toTop(); };
  useEffect(() => { if (pending && catalog) { ask(pending); onPendingDone(); } }, [pending, catalog]);

  const pages = res ? res.ranked.slice(0, 5).map((h, i) => ({ doc: h.doc, page: h.page, rank: i, text: res.filings[h.doc].pages[h.page] || "" })) : [];
  const select = (s) => { setSelected(s); setMobileViewer(true); };

  return (
    <div className="grid h-full min-h-0 lg:grid-cols-[minmax(0,1fr)_minmax(380px,42%)]">
      <ScrollArea ref={scroller} className="min-h-0">
        <div className="mx-auto max-w-[820px] px-5 pb-16 pt-6 sm:px-8">
          {mode === "ask" && (
            <AnimatedContent replay={mode} distance={10} duration={0.4}>
              <div className="pt-[6vh]">
                <BlurText as="h1" text="What do you want to know?" className="text-[26px] font-semibold leading-tight tracking-tight text-zinc-50 sm:text-[32px]" />
                <p className="mt-2 text-sm text-zinc-500">Ask about a company, a year and a number. You get the answer and the page it came from.</p>
              </div>
              <div className="mt-6">
                <PlaceholdersAndVanishInput placeholders={PLACEHOLDERS} onSubmit={ask} disabled={!catalog} leading={<LuZap className="h-4 w-4" />} />
              </div>
              <div className="mt-3">
                <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-2xs", scope ? "border-[#0a84ff]/40 bg-accent-soft text-zinc-100" : "border-line text-zinc-400")}>
                  <LuWaypoints className="h-3 w-3 text-[#0a84ff]" />
                  {scope ? scopeMeta?.name : "All 84 reports"}
                  {scope && <button onClick={() => onScope(null)} aria-label="Clear filing" className="text-zinc-400 hover:text-zinc-100"><LuX className="h-3 w-3" /></button>}
                </span>
              </div>
              {err && <p className="mt-6 text-sm text-zinc-400">{err}</p>}
              <div className="mt-10 text-2xs uppercase tracking-wide text-zinc-500">Or pick one</div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {examples.map((q) => (
                  <button key={q} onClick={() => ask(q)} disabled={!catalog}
                    className="group flex items-start gap-2.5 rounded-xl border border-line bg-panel px-4 py-3.5 text-left text-sm text-zinc-300 transition-colors hover:border-white/20 hover:bg-white/[0.03] hover:text-zinc-50 disabled:opacity-50">
                    <LuCornerDownRight className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500 group-hover:text-[#0a84ff]" />
                    <span>{q}</span>
                  </button>
                ))}
              </div>
              {!catalog && <div className="mt-8 flex items-center gap-2 text-xs text-zinc-500"><LuLoaderCircle className="h-4 w-4 animate-spin" /> Loading reports</div>}
            </AnimatedContent>
          )}

          {mode === "finding" && <Finding question={asking} res={res} catalog={catalog} onDone={() => setMode("result")} />}

          {mode === "result" && res && (
            <AnimatedContent replay={res} distance={10} duration={0.45}>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={back} className="gap-1.5"><LuArrowLeft className="h-3.5 w-3.5" /> Ask another question</Button>
              </div>
              <div className="mt-6">
                <div className="text-[20px] font-medium leading-snug tracking-tight text-zinc-50">{res.question}</div>
                <div className="mt-1 inline-flex items-center gap-1 text-2xs tabular-nums text-zinc-500"><LuClock className="h-3 w-3" />Found in {Math.max(1, Math.round(res.ms))} ms</div>
                <Flow res={res} catalog={catalog} onSelect={select} />
              </div>

              <GraphFacts res={res} catalog={catalog} onSelect={select} />

              <Section n={2} title="How it found the page" className="mt-9">
                <RouteGraph res={res} catalog={catalog} selected={selected} onSelect={select} />
              </Section>

              <div className="mt-9"><Answer res={res} pages={pages} onSelect={select} /></div>
              <div className="mt-9"><Evidence res={res} catalog={catalog} selected={selected} onSelect={select} /></div>

              <div className="mt-12 flex justify-center">
                <Button variant="outline" onClick={back} className="gap-1.5"><LuArrowLeft className="h-4 w-4" /> Ask another question</Button>
              </div>
            </AnimatedContent>
          )}
        </div>
      </ScrollArea>

      <aside className={cn("min-h-0 border-line bg-panel lg:border-l", mobileViewer && mode === "result" ? "fixed inset-0 top-12 z-40 lg:static" : "hidden lg:block")}>
        {mobileViewer && mode === "result" && <button onClick={() => setMobileViewer(false)} className="absolute bottom-4 right-4 z-10 rounded-full border border-line bg-raised p-2.5 text-zinc-300 lg:hidden" aria-label="Close page"><LuX className="h-4 w-4" /></button>}
        {mode === "result"
          ? <Viewer res={res} catalog={catalog} selected={selected} onSelect={setSelected} />
          : <div className="flex h-full items-center justify-center p-8 text-center text-xs text-zinc-500">{mode === "finding" ? "Opening the page..." : "The page behind your answer opens here."}</div>}
      </aside>
    </div>
  );
}
