import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { LuArrowUpRight, LuCornerDownRight, LuLoaderCircle, LuQuote, LuSparkles, LuWaypoints, LuX, LuZap, LuKeyRound, LuShieldCheck } from "react-icons/lu";
import { PlaceholdersAndVanishInput } from "../components/aceternity/placeholders-and-vanish-input.jsx";
import { TextGenerateEffect } from "../components/aceternity/text-generate-effect.jsx";
import AnimatedContent from "../components/reactbits/AnimatedContent.jsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs.jsx";
import { Badge } from "../components/ui/badge.jsx";
import { Button } from "../components/ui/button.jsx";
import { Input } from "../components/ui/input.jsx";
import { ScrollArea } from "../components/ui/scroll-area.jsx";
import { loadFiling } from "../lib/data.js";
import { retrieve, expand } from "../lib/retrieval.js";
import { keyLines, highlight, writeAnswer, loadSettings, saveSettings, PROVIDERS } from "../lib/answer.js";
import { START, snippet, whyLabel } from "../lib/present.js";
import { cn } from "../lib/utils.js";
import { checkCitations } from "../lib/facts.js";
import GraphFacts from "./GraphFacts.jsx";
import RouteGraph from "./RouteGraph.jsx";
import Viewer from "./Viewer.jsx";

const PLACEHOLDERS = [
  "What was Netflix's operating margin in FY2017?",
  "Which segment grew fastest for Johnson & Johnson in 2022?",
  "How much did Boeing spend on R&D in FY2018?",
  "What are Pepsico's main geographies?",
  "Is Adobe's free cash flow growing?",
];

function Section({ title, right, children, className }) {
  return (
    <section className={cn("border-t border-line pt-4", className)}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-2xs font-medium uppercase tracking-wider text-zinc-500">{title}</h2>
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
      <Section title="Answer" right={
        <TabsList>
          <TabsTrigger value="lines"><LuQuote /> Key lines</TabsTrigger>
          <TabsTrigger value="model"><LuSparkles /> Your model</TabsTrigger>
        </TabsList>
      }>
        <TabsContent value="lines">
          {lines.length ? (
            <ol className="space-y-2.5">
              {lines.map((l, i) => (
                <li key={res.question + i} className="flex gap-3 text-[13.5px] leading-relaxed text-zinc-300">
                  <span className="mt-[3px] h-4 w-0.5 shrink-0 rounded bg-[#0a84ff]/70" />
                  <div className="min-w-0">
                    <TextGenerateEffect parts={highlight(l.text, terms)} />{" "}
                    <button onClick={() => onSelect({ doc: l.doc, page: l.page })} className="ml-0.5 inline-flex translate-y-[-1px] items-center rounded bg-white/[0.06] px-1.5 py-px align-middle font-mono text-[10.5px] text-zinc-300 hover:bg-accent-soft hover:text-[#5aaeff]">p.{l.page + 1}</button>
                  </div>
                </li>
              ))}
            </ol>
          ) : <p className="text-sm text-zinc-500">No matching lines on the top pages. Open a cited page to read it.</p>}
          <p className="mt-3 text-2xs text-zinc-500">Lines from the cited pages that match the question best. No model, nothing leaves your browser.</p>
        </TabsContent>
        <TabsContent value="model" className="space-y-3">
          <p className="text-xs leading-relaxed text-zinc-400">Write the answer from the top 4 pages with any OpenAI-compatible endpoint. Groq and OpenRouter have free tiers; Ollama runs on your machine. The key stays in this browser.</p>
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
  const [all, setAll] = useState(false);
  useEffect(() => setAll(false), [res]);
  useEffect(() => {
    if (!ref.current) return;
    const t = gsap.fromTo(ref.current.querySelectorAll("[data-row]"), { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.06, delay: 1.1, ease: "power2.out" });
    return () => t.kill();
  }, [res]);
  const list = res.ranked.slice(0, all ? 10 : 5);
  return (
    <Section title={`Cited pages`} right={<span className="text-2xs text-zinc-500">ranked by the graph walk</span>}>
      <div ref={ref} className="divide-y divide-line overflow-hidden rounded-lg border border-line">
        {list.map((h, i) => {
          const f = catalog.filings.find((x) => x.doc === h.doc);
          const w = whyLabel(h.why);
          const on = selected && selected.doc === h.doc && selected.page === h.page;
          const text = res.filings[h.doc].pages[h.page] || "";
          return (
            <button data-row key={h.doc + h.page} onClick={() => onSelect({ doc: h.doc, page: h.page })}
              className={cn("flex w-full gap-3 px-3.5 py-3 text-left transition-colors", on ? "bg-accent-soft/60" : "hover:bg-white/[0.02]")}>
              <span className={cn("mt-0.5 w-5 shrink-0 font-mono text-[11px]", on ? "text-[#5aaeff]" : "text-zinc-500")}>{String(i + 1).padStart(2, "0")}</span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="text-xs font-medium text-zinc-100">{f?.name || h.doc}</span>
                  <span className="text-xs text-zinc-500">p.{h.page + 1}</span>
                  <Badge variant={w.kind === "passage" ? "outline" : "accent"} className="ml-auto">{w.text}</Badge>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                  {highlight(snippet(text, res.question, 240), expand(res.question)).map((p, k) => (p.hit ? <mark key={k}>{p.w}</mark> : <span key={k}>{p.w}</span>))}
                </p>
              </div>
            </button>
          );
        })}
      </div>
      {!all && res.ranked.length > 5 && <button onClick={() => setAll(true)} className="mt-2 text-2xs text-zinc-500 hover:text-zinc-300">Show pages 6 to 10</button>}
    </Section>
  );
}

export default function Research({ catalog, bench, scope, onScope, pending, onPendingDone }) {
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [selected, setSelected] = useState(null);
  const [mobileViewer, setMobileViewer] = useState(false);

  const scopeMeta = catalog?.filings.find((f) => f.doc === scope);
  const examples = useMemo(() => {
    if (!scope) return START;
    const own = bench.filter((q) => q.doc === scope).map((q) => q.q.split(/(?<=\?)\s/)[0]);
    return own.length ? own.slice(0, 3) : ["What was total revenue in this period?", "What are the main risk factors?"];
  }, [scope, bench]);

  async function ask(q) {
    if (!catalog || !q.trim()) return;
    setBusy(true); setErr("");
    try {
      const r = await retrieve(q, catalog, loadFiling, { forceDoc: scope || null });
      setRes({ ...r, question: q });
      setSelected(r.ranked[0] ? { doc: r.ranked[0].doc, page: r.ranked[0].page } : null);
    } catch (e) { setErr(String(e.message || e)); }
    setBusy(false);
  }
  useEffect(() => { if (catalog && !res) ask(START[0]); }, [catalog]);
  useEffect(() => { if (pending && catalog) { ask(pending); onPendingDone(); } }, [pending, catalog]);

  const pages = res ? res.ranked.slice(0, 5).map((h, i) => ({ doc: h.doc, page: h.page, rank: i, text: res.filings[h.doc].pages[h.page] || "" })) : [];
  const select = (s) => { setSelected(s); setMobileViewer(true); };
  const routed = res && catalog.filings.find((f) => f.doc === res.docs[0]);
  const needs = res ? [...new Set(res.ranked.slice(0, 5).map((h) => whyLabel(h.why).text))].filter((t) => t !== "Passage match") : [];

  return (
    <div className="grid h-full min-h-0 lg:grid-cols-[minmax(0,1fr)_minmax(380px,42%)]">
      <ScrollArea className="min-h-0">
        <div className="mx-auto max-w-[820px] px-5 pb-16 pt-6 sm:px-8">
          <PlaceholdersAndVanishInput placeholders={PLACEHOLDERS} onSubmit={ask} disabled={busy || !catalog} leading={<LuZap className="h-4 w-4" />} />
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-2xs", scope ? "border-[#0a84ff]/40 bg-accent-soft text-zinc-100" : "border-line text-zinc-400")}>
              <LuWaypoints className="h-3 w-3 text-[#0a84ff]" />
              {scope ? scopeMeta?.name : "All 84 filings, the graph picks one"}
              {scope && <button onClick={() => onScope(null)} aria-label="Clear filing" className="text-zinc-400 hover:text-zinc-100"><LuX className="h-3 w-3" /></button>}
            </span>
            {examples.map((q) => (
              <button key={q} onClick={() => ask(q)} disabled={busy} className="max-w-[260px] truncate rounded-md px-2 py-1 text-2xs text-zinc-500 hover:bg-white/[0.04] hover:text-zinc-200">
                <LuCornerDownRight className="mr-1 inline h-3 w-3" />{q}
              </button>
            ))}
          </div>

          {err && <p className="mt-6 text-sm text-zinc-400">{err}</p>}
          {!res && !err && <div className="mt-16 flex items-center gap-2 text-xs text-zinc-500"><LuLoaderCircle className="h-4 w-4 animate-spin" /> Loading the filing graph</div>}

          {res && (
            <AnimatedContent replay={res} distance={10} duration={0.45} className={cn("transition-opacity", busy && "opacity-50")}>
              <div className="mt-8">
                <h1 className="text-[22px] font-semibold leading-snug tracking-tight text-zinc-50">{res.question}</h1>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500">
                  <span>Routed to <span className="text-zinc-300">{routed?.name || res.docs[0]}</span></span>
                  {needs.length > 0 && <span>via <span className="text-zinc-300">{needs.slice(0, 2).join(", ").toLowerCase()}</span></span>}
                  <span className="tabular-nums">{Math.max(1, Math.round(res.ms))} ms in your browser</span>
                </div>
              </div>

              <Section title="Graph path" className="mt-6" right={<span className="text-2xs text-zinc-500">click a page to open it</span>}>
                <RouteGraph res={res} catalog={catalog} selected={selected} onSelect={select} />
              </Section>

              <GraphFacts res={res} catalog={catalog} onSelect={select} />
              <div className="mt-7"><Answer res={res} pages={pages} onSelect={select} /></div>
              <div className="mt-7"><Evidence res={res} catalog={catalog} selected={selected} onSelect={select} /></div>

              <p className="mt-6 flex gap-2 text-2xs leading-relaxed text-zinc-500">
                <LuKeyRound className="mt-px h-3.5 w-3.5 shrink-0" />
                Same routing, statement and section steps as the Python pipeline, on graphs exported from SelfGraph. Same top 10 pages on 148 of the 150 benchmark questions.
                <a href="#/method" className="inline-flex shrink-0 items-center text-zinc-300 hover:text-white">Method <LuArrowUpRight className="h-3 w-3" /></a>
              </p>
            </AnimatedContent>
          )}
        </div>
      </ScrollArea>

      <aside className={cn("min-h-0 border-line bg-panel lg:border-l", mobileViewer ? "fixed inset-0 top-12 z-40 lg:static" : "hidden lg:block")}>
        {mobileViewer && <button onClick={() => setMobileViewer(false)} className="absolute bottom-4 right-4 z-10 rounded-full border border-line bg-raised p-2.5 text-zinc-300 lg:hidden" aria-label="Close page"><LuX className="h-4 w-4" /></button>}
        <Viewer res={res} catalog={catalog} selected={selected} onSelect={setSelected} />
      </aside>
    </div>
  );
}
