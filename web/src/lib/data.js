// Loads the graphs exported by web/scripts/export_graphs.py. Filing files are gzipped JSON.
const cache = new Map();
let catalogP = null, benchP = null;

async function readJson(res) {
  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf[0] === 0x1f && buf[1] === 0x8b) {
    const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"));
    return JSON.parse(await new Response(stream).text());
  }
  return JSON.parse(new TextDecoder().decode(buf));
}

export const loadCatalog = () => (catalogP ??= fetch("/data/catalog.json").then((r) => r.json()));
export const loadBenchmark = () => (benchP ??= fetch("/data/benchmark.json").then((r) => r.json()));
export function loadFiling(doc) {
  if (!cache.has(doc)) cache.set(doc, fetch(`/data/filings/${doc}.json.gz`).then((r) => {
    if (!r.ok) throw new Error(`Could not load ${doc}`);
    return readJson(r);
  }));
  return cache.get(doc);
}

export const SECTION_LABEL = {
  mdna: "MD&A", results: "results of operations", liquidity: "liquidity", business: "Item 1, business",
  risk: "risk factors", legal: "legal proceedings", equity: "market for equity", segments: "segments note",
  acquisitions: "acquisitions note", restructuring: "restructuring note", cover: "cover page", event: "8-K item",
  financials: "financial statements",
};
export const TYPE_LABEL = { "10k": "10-K", "10q": "10-Q", "8k": "8-K", Earnings: "Earnings release" };

let productP = null;
const productCache = new Map();
export const loadProductIndex = () => (productP ??= fetch("/data/product/index.json").then((r) => r.json()));
export function loadProduct(slug) {
  if (!productCache.has(slug)) productCache.set(slug, fetch(`/data/product/${slug}.json`).then((r) => r.json()));
  return productCache.get(slug);
}

// Filings built live by /api/live: their pages come with the response, so the viewer reads them from here.
export function registerFiling(doc, pages) { cache.set(doc, Promise.resolve({ doc, pages })); }
export async function buildLive(form) {
  const r = await fetch("/api/live", { method: "POST", body: form });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.detail || `The builder answered ${r.status}`);
  for (const [doc, pages] of Object.entries(j.pages)) registerFiling(doc, pages);
  return j;
}
