// Runs the browser port on the 150 FinanceBench questions and compares it with the Python run.
// Usage: node web/scripts/check_port.mjs   (after web/scripts/export_graphs.py)
import fs from "node:fs"; import zlib from "node:zlib"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { retrieve } from "../src/lib/retrieval.js";
const WEB = path.dirname(path.dirname(fileURLToPath(import.meta.url))), ROOT = path.dirname(WEB);
const data = path.join(WEB, "public/data");
const catalog = JSON.parse(fs.readFileSync(path.join(data, "catalog.json")));
const cache = {};
const load = async (d) => (cache[d] ??= JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(data, "filings", d + ".json.gz")))));
const qs = fs.readFileSync(path.join(ROOT, "data/questions.jsonl"), "utf8").trim().split("\n").map(JSON.parse);
const py = Object.fromEntries(JSON.parse(fs.readFileSync(path.join(ROOT, "results/selfgraph_ontology_statements_sections.json"))).per_question.map((r) => [r.id, r]));
let p1 = 0, p10 = 0, same10 = 0, sameFirst = 0, route = 0; const ms = [];
for (const q of qs) {
  const r = await retrieve(q.question, catalog, load);
  ms.push(r.ms);
  const top = r.ranked.slice(0, 10).map((h) => `${h.doc}#p${h.page}`);
  const gold = new Set(q.gold.map(([d, p]) => `${d}#p${p}`));
  p1 += gold.has(top[0]); p10 += top.some((x) => gold.has(x)); route += r.docs[0] === q.doc;
  same10 += JSON.stringify(top) === JSON.stringify(py[q.id].top10); sameFirst += top[0] === py[q.id].top10[0];
}
const n = qs.length; ms.sort((a, b) => a - b);
const out = { n, page_hit1: +(p1 / n).toFixed(4), page_hit10: +(p10 / n).toFixed(4), route_top1: +(route / n).toFixed(4),
  same_top10_as_python: same10, same_first_page_as_python: sameFirst, p50_ms: Math.round(ms[n >> 1]) };
console.log(out);
fs.writeFileSync(path.join(ROOT, "results/web_port_check.json"), JSON.stringify(out, null, 1));
