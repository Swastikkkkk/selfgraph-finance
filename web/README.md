# SelfGraph Finance, the site

React + Tailwind + GSAP, static, hosted free on Vercel (root directory `web`). Live at https://selfgraph-finance.vercel.app.

- `public/data/catalog.json`: the catalog graph (companies, filings, statement and section pages), exported from SelfGraph.
- `public/data/filings/*.json.gz`: per filing, the chunks SelfGraph stored (page, length, stem counts for BM25) and the page texts.
- `src/lib/retrieval.js`: the routing, statement, section and passage-search steps of `selfgraph_rag/evaluate.py`, run in the browser.
- Answer step: no model needed for retrieval. To write an answer, bring any OpenAI-compatible endpoint (Groq or OpenRouter free tiers, or Ollama locally). The key stays in the browser.

Rebuild the data and check the port against the Python run:

```bash
python web/scripts/export_graphs.py --graphs graphs --data data --out web/public/data
node web/scripts/check_port.mjs     # same top 10 pages as Python on 148 of 150 questions
cd web && npm install && npm run dev
```

Hosted vs local: the benchmark runs every graph on a HydraDB node (or embedded Kuzu). A database node doesn't fit free static hosting, so the site serves the same graphs as static files. The two runs differ on 2 of 150 questions, both from one rule the site adds: a ticker written in capitals (COST, KO) must appear in capitals, so the word "costs" no longer names Costco. The benchmark numbers come only from the Python run.

## Launch video

Put the launch video in `web/public/video/` as `launch-16x9.mp4` (and optionally `launch-9x16.mp4` and `launch-poster.jpg`), or set a YouTube id in `src/lib/media.js`. The home page, the top bar's Watch button and the video section show up once one of them exists, and stay hidden until then.

The voiceover on `launch-9x16.mp4` is generated locally with the open-source Kokoro TTS model (Apache-2.0, voice `af_heart`), one line per on-screen caption.
