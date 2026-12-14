import { SECTION_LABEL } from "./data.js";
import { expand, STATEMENT_NAMES } from "./retrieval.js";

export const REPO = "https://github.com/Swastikkkkk/selfgraph-finance";

export const START = [
  "What is the FY2018 capital expenditure amount (in USD millions) for 3M? Use the cash flow statement.",
  "What drove the change in AMD's gross margin in FY2022?",
  "Does Paypal have positive working capital based on FY2022 data?",
  "What are the geographies that Pepsico primarily operates in as of FY2022?",
];

export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export function whyLabel(why) {
  if (!why) return { key: "passage", text: "Passage match", kind: "passage" };
  if (why.startsWith("statement:")) return { key: why, text: cap(STATEMENT_NAMES[why.slice(10)]), kind: "statement" };
  return { key: why, text: cap(SECTION_LABEL[why] || why), kind: "section" };
}

export function snippet(text, question, n = 300) {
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

export const trunc = (s, n) => (s && s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s || "");
