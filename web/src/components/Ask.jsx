import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { LuBuilding2, LuFileText, LuTable2, LuBookOpen, LuSearch, LuArrowRight, LuChevronDown, LuLoaderCircle, LuKeyRound, LuSparkles, LuQuote, LuCpu } from "react-icons/lu";
import { Card, Badge, Button, Highlighted, cx } from "./ui.jsx";
import { loadCatalog, loadBenchmark, loadFiling, SECTION_LABEL, TYPE_LABEL } from "../lib/data.js";
import { retrieve, expand, STATEMENT_NAMES } from "../lib/retrieval.js";
import { keyLines, highlight, writeAnswer, loadSettings, saveSettings, PROVIDERS } from "../lib/answer.js";

const AUTO = "__auto__";
const START = [
  "What is the FY2018 capital expenditure amount (in USD millions) for 3M? Use the cash flow statement.",
  "What drove the change in AMD's gross margin in FY2022?",
  "Does Paypal have positive working capital based on FY2022 data?",
  "What are the geographies that Pepsico primarily operates in as of FY2022?",
];

function whyLabel(why) {
  if (!why) return { text: "passage match", tone: "zinc" };
  if (why.startsWith("statement:")) return { text: STATEMENT_NAMES[why.slice(10)], tone: "blue" };
  return { text: "in " + (SECTION_LABEL[why] || why), tone: "dark" };
}

function snippet(text, question, n = 360) {
  const q = expand(question).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 3);
  let best = 0, bestAt = 0;
  for (let i = 0; i < text.length; i += 80) {
    const w = text.slice(i, i + n).toLowerCase();
    const s = q.reduce((a, t) => a + (w.includes(t) ? 1 : 0), 0) + (/\d{2,}/.test(w) ? 0.5 : 0);
    if (s > best) { best = s; bestAt = i; }
  }
  const start = Math.max(0, text.lastIndexOf(" ", bestAt) + 1);
  return (start > 0 ? "... " : "") + text.slice(start, start + n).trim() + (start + n < text.length ? " ..." : "");
}

function PathView({ res, catalog }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!ref.current) return;
    const nodes = ref.current.querySelectorAll("[data-node]"), lines = ref.current.querySelectorAll("[data-line]");
    const tl = gsap.timeline();
    tl.fromTo(nodes, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.28, ease: "power2.out" })
      .fromTo(lines, { scaleX: 0 }, { scaleX: 1, duration: 0.35, stagger: 0.28, ease: "power1.inOut" }, 0.2);
    return () => tl.kill();
  }, [res]);
  const f = catalog.filings.find((x) => x.doc === res.docs[0]);
  const needs = [...res.statements.map((k) => STATEMENT_NAMES[k]), ...res.sections.map((k) => SECTION_LABEL[k] || k)];
  const steps = [
    { icon: LuBuilding2, k: "Company", v: res.company || "(none named)", sub: res.routedBy === "picked" ? "you picked the filing" : res.routedBy === "search" ? "no company named: searched every filing" : "found in your question" },
    { icon: LuFileText, k: "Filing", v: f?.name || res.docs[0], sub: res.docs[1] ? "next: " + (catalog.filings.find((x) => x.doc === res.docs[1])?.name || res.docs[1]) : `${f?.n_pages || ""} pages` },
    { icon: needs.length ? LuTable2 : LuSearch, k: "Needs", v: needs.length ? needs.slice(0, 2).join(", ") : "passage search", sub: needs.length > 2 ? "+ " + needs.slice(2).join(", ") : needs.length ? "from the graph's statement and section edges" : "no statement or section named" },
    { icon: LuBookOpen, k: "Cited pages", v: res.ranked.slice(0, 3).map((h) => "p." + (h.page + 1)).join(", "), sub: `${Math.max(1, Math.round(res.ms))} ms in your browser` },
  ];
  return (
    <div ref={ref} className="grid gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] md:items-stretch">
      {steps.map((s, i) => (
        <FragmentStep key={s.k} s={s} last={i === steps.length - 1} />
      ))}
    </div>
  );
}
function FragmentStep({ s, last }) {
  const Icon = s.icon;
  return (
    <>
      <div data-node className="rounded-xl border border-zinc-200 bg-white p-4">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-zinc-500"><Icon className="h-4 w-4 text-blue-600" />{s.k}</div>
        <div className="mt-2 font-display text-[15px] font-semibold leading-snug">{s.v}</div>
        <div className="mt-1 text-xs leading-relaxed text-zinc-500">{s.sub}</div>
      </div>
      {!last && (
        <div className="hidden items-center md:flex">
          <div data-line className="h-px w-6 origin-left bg-zinc-300" />
          <LuArrowRight className="-ml-1 h-3.5 w-3.5 text-zinc-400" />
        </div>
      )}
    </>
  );
}

function PageCard({ h, i, question, filing, open, onToggle }) {
  const text = filing.pages[h.page] || "";
  const w = whyLabel(h.why);
  return (
    <div data-page className="rounded-xl border border-zinc-200 bg-white">
      <button onClick={onToggle} className="flex w-full items-start gap-4 p-4 text-left">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-zinc-900 font-mono text-xs text-white">{i + 1}</span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">{filing.name} <span className="text-zinc-500">p.{h.page + 1}</span></span>
            <Badge tone={w.tone}>{w.text}</Badge>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600"><Highlighted parts={highlight(snippet(text, question), expand(question))} /></p>
        </div>
        <LuChevronDown className={cx("mt-1 h-4 w-4 shrink-0 text-zinc-400 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="max-h-96 overflow-auto border-t border-zinc-100 px-5 py-4 text-sm leading-relaxed text-zinc-700 page-text">
          <Highlighted parts={highlight(text, expand(question))} />
        </div>
      )}
    </div>
  );
}

function AnswerBox({ question, pages }) {
  const [tab, setTab] = useState("lines");
  const [settings, setSettings] = useState(loadSettings);
  const [state, setState] = useState({ busy: false, text: "", err: "" });
  const lines = useMemo(() => keyLines(question, pages), [question, pages]);
  useEffect(() => setState({ busy: false, text: "", err: "" }), [question, pages]);
  const set = (patch) => { const s = { ...settings, ...patch }; setSettings(s); saveSettings(s); };
  async function go() {
    setState({ busy: true, text: "", err: "" });
    try { setState({ busy: false, text: await writeAnswer(question, pages.slice(0, 4), settings), err: "" }); }
    catch (e) { setState({ busy: false, text: "", err: String(e.message || e) }); }
  }
  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-lg font-semibold">Answer</h3>
        <div className="flex rounded-xl border border-zinc-200 bg-zinc-50 p-1 text-sm">
          {[["lines", "Key lines, no model"], ["model", "Write it with a model"]].map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} className={cx("rounded-lg px-3 py-1.5", tab === k ? "bg-white font-medium shadow-sm ring-1 ring-zinc-200" : "text-zinc-600")}>{l}</button>
          ))}
        </div>
      </div>
      {tab === "lines" ? (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-zinc-500">The lines on the cited pages that match your question best. Free, nothing leaves your browser.</p>
          {lines.length ? lines.map((l, i) => (
            <div key={i} className="flex gap-3 rounded-xl bg-zinc-50 p-3 text-sm leading-relaxed">
              <LuQuote className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
              <div><Highlighted parts={highlight(l.text, expand(question))} /> <span className="whitespace-nowrap text-zinc-500">(p.{l.page + 1})</span></div>
            </div>
          )) : <p className="text-sm text-zinc-500">No matching lines on the top pages.</p>}
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <p className="text-sm text-zinc-500">Bring your own model: any OpenAI-compatible endpoint. Groq and OpenRouter have free tiers, Ollama runs on your machine. Your key stays in this browser and goes only to the endpoint you pick.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-sm"><span className="mb-1 block text-zinc-500">Provider</span>
              <select value={settings.provider} onChange={(e) => set({ provider: e.target.value, base: PROVIDERS[e.target.value].base, model: PROVIDERS[e.target.value].model })}
                className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2">{Object.entries(PROVIDERS).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}</select></label>
            <label className="text-sm"><span className="mb-1 block text-zinc-500">Model</span>
              <input value={settings.model} onChange={(e) => set({ model: e.target.value })} className="w-full rounded-xl border border-zinc-200 px-3 py-2" /></label>
            <label className="text-sm"><span className="mb-1 block text-zinc-500">API key</span>
              <input type="password" value={settings.key} placeholder={PROVIDERS[settings.provider]?.needsKey ? "your key" : "not needed"} onChange={(e) => set({ key: e.target.value })} className="w-full rounded-xl border border-zinc-200 px-3 py-2" /></label>
          </div>
          {settings.provider === "custom" && (
            <label className="block text-sm"><span className="mb-1 block text-zinc-500">Base URL</span>
              <input value={settings.base} onChange={(e) => set({ base: e.target.value })} placeholder="https://.../v1" className="w-full rounded-xl border border-zinc-200 px-3 py-2" /></label>
          )}
          <Button variant="blue" onClick={go} disabled={state.busy || !settings.model || !settings.base}>
            {state.busy ? <LuLoaderCircle className="h-4 w-4 animate-spin" /> : <LuSparkles className="h-4 w-4" />} Write the answer from the top 4 pages
          </Button>
          {state.err && <p className="rounded-xl bg-zinc-50 p-3 text-sm text-zinc-700">The model call failed: {state.err}</p>}
          {state.text && <div className="whitespace-pre-wrap rounded-xl bg-zinc-50 p-4 text-sm leading-relaxed">{state.text}</div>}
        </div>
      )}
    </Card>
  );
}

export default function Ask() {
  const [catalog, setCatalog] = useState(null);
  const [bench, setBench] = useState([]);
  const [company, setCompany] = useState(AUTO);
  const [doc, setDoc] = useState("");
  const [question, setQuestion] = useState(START[0]);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [open, setOpen] = useState(0);
  const pagesRef = useRef(null);

  useEffect(() => { loadCatalog().then(setCatalog); loadBenchmark().then(setBench); }, []);
  const filings = useMemo(() => (catalog && company !== AUTO ? catalog.filings.filter((f) => f.company === company).sort((a, b) => b.fiscal_year - a.fiscal_year || a.doc.localeCompare(b.doc)) : []), [catalog, company]);
  useEffect(() => { setDoc(filings[0]?.doc || ""); }, [filings]);
  const examples = useMemo(() => {
    if (company === AUTO) return START;
    const own = bench.filter((q) => q.doc === doc).map((q) => q.q.split(/(?<=\?)\s/)[0]);
    return own.length ? own.slice(0, 4) : [`What was total revenue in this filing's period?`, `What are the main risk factors?`];
  }, [company, doc, bench]);

  async function ask(qText = question) {
    if (!catalog || !qText.trim()) return;
    setBusy(true); setErr("");
    try {
      const r = await retrieve(qText, catalog, loadFiling, { forceDoc: company === AUTO ? null : doc });
      setRes({ ...r, question: qText }); setOpen(0);
    } catch (e) { setErr(String(e.message || e)); }
    setBusy(false);
  }
  useEffect(() => { if (catalog && !res) ask(START[0]); }, [catalog]); // a first answer on load
  useEffect(() => {
    if (!res || !pagesRef.current) return;
    const t = gsap.fromTo(pagesRef.current.querySelectorAll("[data-page]"), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, stagger: 0.08, delay: 0.9 });
    return () => t.kill();
  }, [res]);

  const top = res ? res.ranked.slice(0, 5) : [];
  const pagesForAnswer = res ? top.map((h, i) => ({ doc: h.doc, page: h.page, rank: i, text: res.filings[h.doc].pages[h.page] || "" })) : [];
  const metaOf = (d) => catalog?.filings.find((f) => f.doc === d) || { name: d };

  return (
    <section id="ask" className="mx-auto max-w-6xl px-5 py-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight">Ask a filing</h2>
          <p className="mt-2 max-w-2xl text-zinc-600">84 filings from 32 companies, 12,013 pages. Pick a filing or let the graph route your question.</p>
        </div>
        <Badge tone="zinc"><LuCpu className="h-3.5 w-3.5" /> runs in your browser</Badge>
      </div>

      <Card className="p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm"><span className="mb-1 block text-zinc-500">Company</span>
            <select value={company} onChange={(e) => setCompany(e.target.value)} className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5">
              <option value={AUTO}>Route from my question</option>
              {catalog?.companies.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </select></label>
          <label className="text-sm"><span className="mb-1 block text-zinc-500">Filing</span>
            <select value={doc} disabled={company === AUTO} onChange={(e) => setDoc(e.target.value)} className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-2.5 disabled:bg-zinc-50 disabled:text-zinc-400">
              {company === AUTO ? <option>The graph picks it</option> : filings.map((f) => <option key={f.doc} value={f.doc}>{f.name}</option>)}
            </select></label>
        </div>
        <div className="mt-4">
          <textarea value={question} onChange={(e) => setQuestion(e.target.value)} rows={2}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(); } }}
            className="w-full resize-none rounded-xl border border-zinc-200 px-4 py-3 text-[15px] leading-relaxed outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            placeholder="Ask about revenue, capex, margins, segments, risks..." />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {examples.map((q) => (
              <button key={q} onClick={() => { setQuestion(q); ask(q); }} className="max-w-xs truncate rounded-full border border-zinc-200 bg-white px-3 py-1 text-xs text-zinc-600 hover:border-zinc-300 hover:text-zinc-900">{q}</button>
            ))}
          </div>
          <Button onClick={() => ask()} disabled={busy || !catalog}>
            {busy ? <LuLoaderCircle className="h-4 w-4 animate-spin" /> : <LuSearch className="h-4 w-4" />} Ask
          </Button>
        </div>
      </Card>

      {err && <p className="mt-4 text-sm text-zinc-700">{err}</p>}
      {res && (
        <div className="mt-8 space-y-6">
          <div>
            <div className="mb-3 text-sm font-medium text-zinc-500">Graph path</div>
            <PathView res={res} catalog={catalog} />
          </div>
          <div className="grid gap-6 lg:grid-cols-[1.3fr_1fr]">
            <div ref={pagesRef} className="space-y-3">
              <div className="text-sm font-medium text-zinc-500">Cited pages</div>
              {top.map((h, i) => (
                <PageCard key={h.doc + h.page} h={h} i={i} question={res.question} filing={{ ...res.filings[h.doc], name: metaOf(h.doc).name }}
                  open={open === i} onToggle={() => setOpen(open === i ? -1 : i)} />
              ))}
            </div>
            <div className="space-y-3">
              <div className="text-sm font-medium text-zinc-500">&nbsp;</div>
              <AnswerBox question={res.question} pages={pagesForAnswer} />
              <p className="flex gap-2 px-1 text-xs leading-relaxed text-zinc-500"><LuKeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                Retrieval uses no model and no key. It runs the same routing, statement and section steps as the Python pipeline on graphs exported from SelfGraph, and gives the same top 10 pages on 148 of the 150 benchmark questions.</p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
