// Answer step. Retrieval needs no model. Writing an answer uses a model the user brings:
// any OpenAI-compatible endpoint (Groq and OpenRouter have free tiers, Ollama runs locally). The key stays in
// this browser (localStorage) and is sent only to the endpoint the user picks.
import { queryStems, stem, tokens } from "./retrieval.js";

export const PROVIDERS = {
  groq: { label: "Groq", base: "https://api.groq.com/openai/v1", model: "llama-3.3-70b-versatile", needsKey: true },
  openrouter: { label: "OpenRouter", base: "https://openrouter.ai/api/v1", model: "meta-llama/llama-3.3-70b-instruct:free", needsKey: true },
  ollama: { label: "Ollama (local)", base: "http://localhost:11434/v1", model: "qwen2.5:7b", needsKey: false },
  custom: { label: "Other", base: "", model: "", needsKey: true },
};

export function loadSettings() {
  try { return JSON.parse(localStorage.getItem("sgf-model") || "null") || { provider: "groq", ...PROVIDERS.groq, key: "" }; }
  catch { return { provider: "groq", ...PROVIDERS.groq, key: "" }; }
}
export const saveSettings = (s) => localStorage.setItem("sgf-model", JSON.stringify(s));

export async function writeAnswer(question, pages, settings, signal) {
  const ctx = pages.map((p) => `[${p.doc} p.${p.page + 1}]\n${p.text.slice(0, 6000)}`).join("\n\n---\n\n");
  const body = {
    model: settings.model,
    temperature: 0,
    messages: [
      { role: "system", content: "You are a financial analyst. Answer only from the filing pages given. Show the figures you use and the calculation if there is one. Cite pages like [p.60]. If the pages do not contain the answer, say so." },
      { role: "user", content: `Pages:\n\n${ctx}\n\nQuestion: ${question}` },
    ],
  };
  const res = await fetch(settings.base.replace(/\/$/, "") + "/chat/completions", {
    method: "POST", signal,
    headers: { "Content-Type": "application/json", ...(settings.key ? { Authorization: `Bearer ${settings.key}` } : {}) },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 200)}`);
  const j = await res.json();
  return j.choices?.[0]?.message?.content || "(empty answer)";
}

// No model: the lines on the cited pages that match the question best, numbers first.
export function keyLines(question, pages, n = 4) {
  const terms = queryStems(question);
  const out = [];
  for (const p of pages) {
    const clean = p.text.replace(/table of contents\s*\d*/gi, " ").replace(/\s{2,}/g, "  ");
    const parts = clean.split(/(?<=[.;])\s+(?=[A-Z(])|\s{2,}/).flatMap((s) => (s.length > 320 ? s.match(/.{1,320}(\s|$)/g) : [s]));
    for (const s of parts) {
      const st = new Set(tokens(s).map(stem));
      let hit = 0;
      for (const t of terms) if (st.has(t)) hit++;
      if (!hit) continue;
      const nums = (s.match(/\$?\(?\d[\d,]*\.?\d*\)?%?/g) || []).filter((x) => x.replace(/\D/g, "").length >= 2).length;
      const heading = /consolidated statements? of|consolidated balance sheets?|\(in (millions|thousands)/i.test(s) ? 1.5 : 0;
      out.push({ doc: p.doc, page: p.page, text: s.trim(), score: hit + Math.min(nums, 3) * 0.6 + (p.rank === 0 ? 0.5 : 0) - heading });
    }
  }
  return out.sort((a, b) => b.score - a.score).slice(0, n);
}

export function highlight(text, question) {
  const terms = queryStems(question);
  const parts = text.split(/([\p{L}\p{N}]+)/u);
  return parts.map((w, i) => ({ w, hit: i % 2 === 1 && terms.has(stem(w.toLowerCase())) && w.length > 2 }));
}
