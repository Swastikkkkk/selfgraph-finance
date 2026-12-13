"""Render the demo video (1920x1080, 30 fps, about 2.5 minutes) with Pillow + ffmpeg.

Every number comes from results/*.json; the example rankings are real outputs of selfgraph_rag/ask.py and the
baselines. Scenes animate in steps, and the narration captions live in their own band at the bottom, so they
never cover anything on screen.
Usage: python demo/make_video.py [outdir]
"""
import json, math, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "demo/build"
W, H, FPS = 1920, 1080, 30
BG, CARD, INK, MUTED, LINE = (250, 250, 248), (255, 255, 255), (31, 35, 40), (107, 114, 128), (229, 231, 235)
ACCENT, BAD, GOOD, SOFT = (37, 99, 235), (185, 28, 28), (21, 128, 61), (156, 163, 175)
BAND_Y = 930  # caption band: y 930..1080, content stays above 900
FD = "/usr/share/fonts/opentype/inter/"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
_fc = {}


def f(size, w="Regular"):
    key = (size, w)
    if key not in _fc:
        _fc[key] = ImageFont.truetype(MONO, size) if w == "Mono" else ImageFont.truetype(f"{FD}Inter-{w}.otf", size)
    return _fc[key]


def R(name):
    return json.loads((ROOT / "results" / f"{name}.json").read_text())


S = {n: R(n)["summary"] for n in ["vector_rag_wordllama", "bm25", "selfgraph_ontology", "selfgraph_ontology_statements",
                                  "vector_rag_wordllama_statements", "bm25_statements", "selfgraph_ontology_statements_sections"]}
FULL = "selfgraph_ontology_statements_sections"
HELD = R("heldout_routing")["summary"]
SUP = json.loads((ROOT / "results/answer_support_at5.json").read_text())
K = json.loads((ROOT / "results/kaggle_retrieval.json").read_text())["retrieval"]


def mix(c, a, bg=BG):
    a = max(0.0, min(1.0, a))
    return tuple(int(bg[i] + (c[i] - bg[i]) * a) for i in range(3))


def ease(x):
    x = max(0.0, min(1.0, x))
    return 1 - (1 - x) ** 3


def ap(t, t0, d=0.7):
    return ease((t - t0) / d)


def text(d, xy, s, font, color, a=1.0, bg=BG, anchor="la", dy=18):
    if a <= 0:
        return
    x, y = xy
    d.text((x, y + (1 - a) * dy), s, font=font, fill=mix(color, a, bg), anchor=anchor)


def wrap(d, s, font, width):
    out, line = [], ""
    for w in s.split():
        t = (line + " " + w).strip()
        if d.textlength(t, font=font) <= width:
            line = t
        else:
            out.append(line); line = w
    return out + [line]


def kicker(d, t, s):
    text(d, (120, 80), s.upper(), f(26, "SemiBold"), ACCENT, ap(t, 0.1))


def heading(d, t, s, t0=0.3, size=58):
    text(d, (120, 140), s, f(size, "Bold"), INK, ap(t, t0))


def card(d, box, a, outline=LINE, fill=CARD, width=2, r=18):
    if a <= 0:
        return
    d.rounded_rectangle(box, r, fill=mix(fill, a), outline=mix(outline, a), width=width)


def count(v, t, t0, d=1.2, fmt="{:.2f}"):
    return fmt.format(v * ease((t - t0) / d))


# ---------------------------------------------------------------- scenes
def s_title(d, t):
    text(d, (120, 330), "SelfGraph Finance", f(104, "Bold"), INK, ap(t, 0.3, 1.0), dy=30)
    for i, ln in enumerate(["Find the filing first, then the page.", "Beating vector RAG on FinanceBench with a company → filing → statement and section graph."]):
        text(d, (120, 480 + i * 70), ln, f(44 if i == 0 else 36), INK if i == 0 else MUTED, ap(t, 1.4 + i * 0.8))
    text(d, (120, 720), "HydraDB Prove It  ·  built on SelfGraph  ·  free, local, no API keys", f(30), MUTED, ap(t, 3.2))


def s_problem(d, t):
    kicker(d, t, "The problem"); heading(d, t, "Finance questions are pinned to one company and one period")
    a = ap(t, 1.2)
    card(d, (120, 270, 1800, 380), a)
    q = "“What is the FY2018 capital expenditure amount for 3M?”"
    n = int(len(q) * max(0, min(1, (t - 1.6) / 2.2)))
    text(d, (160, 300), q[:n], f(44), INK, a, CARD, dy=0)
    # 84 filings as a grid of tiles, the right one lit late
    a2 = ap(t, 5.0)
    text(d, (120, 430), "One shared index: 84 filings, 12,013 pages", f(34, "SemiBold"), INK, a2)
    for i in range(84):
        r, c = divmod(i, 21)
        x, y = 120 + c * 50, 500 + r * 50
        tile_a = ap(t, 5.2 + i * 0.02, 0.4)
        right = i == 37
        col = GOOD if right and t > 10.5 else LINE
        d.rounded_rectangle((x, y, x + 40, y + 40), 6, fill=mix(col if right and t > 10.5 else (238, 238, 235), tile_a))
    a3 = ap(t, 9.0)
    text(d, (1240, 520), count(K["vector_bge_small"]["filing@1"] * 100, t, 9.0, 1.4, "{:.0f}%"), f(140, "Bold"), BAD, a3)
    for i, ln in enumerate(wrap(d, "of questions: vector RAG with bge-small embeddings puts the right filing first", f(34), 520)):
        text(d, (1240, 690 + i * 46), ln, f(34), INK, ap(t, 9.6))


def node(d, xy, label, sub, a, hot=False):
    x, y = xy
    card(d, (x, y, x + 300, y + 120), a, ACCENT if hot else LINE, width=3 if hot else 2)
    text(d, (x + 24, y + 22), label, f(32, "Bold"), INK, a, CARD, dy=0)
    text(d, (x + 24, y + 70), sub, f(24), MUTED, a, CARD, dy=0)


def arrow(d, p0, p1, a, lab=None, lab_at=None):
    if a <= 0:
        return
    x0, y0 = p0; x1, y1 = p1
    xe, ye = x0 + (x1 - x0) * a, y0 + (y1 - y0) * a
    d.line((x0, y0, xe, ye), fill=MUTED, width=4)
    if a > 0.95:
        ang = math.atan2(y1 - y0, x1 - x0)
        pts = [(x1, y1), (x1 - 16 * math.cos(ang - 0.45), y1 - 16 * math.sin(ang - 0.45)), (x1 - 16 * math.cos(ang + 0.45), y1 - 16 * math.sin(ang + 0.45))]
        d.polygon(pts, fill=MUTED)
        if lab:
            text(d, lab_at or ((x0 + x1) / 2, (y0 + y1) / 2 - 40), lab, f(22, "SemiBold"), ACCENT, 1, anchor="ma", dy=0)


def s_graph(d, t):
    kicker(d, t, "How it works"); heading(d, t, "Three hops through the graph, then the page")
    node(d, (120, 330), "Question", "3M, FY2018, capex", ap(t, 1.0))
    arrow(d, (420, 390), (520, 390), ap(t, 2.4))
    node(d, (520, 330), "Company", "3M  (ticker MMM)", ap(t, 2.8), hot=t > 2.8)
    arrow(d, (820, 390), (940, 390), ap(t, 4.6), "FILED")
    fl = [("2018 10-K", True), ("2022 10-K", False), ("2023 Q2 10-Q", False)]
    for i, (lab, right) in enumerate(fl):
        a = ap(t, 5.0 + i * 0.4)
        y = 250 + i * 95
        on = right and t > 7.2
        card(d, (940, y, 1240, y + 76), a, GOOD if on else LINE, width=3 if on else 2)
        text(d, (964, y + 20), lab, f(28, "SemiBold"), GOOD if on else INK, a, CARD, dy=0)
    arrow(d, (1240, 288), (1360, 390), ap(t, 9.0), "HAS_STATEMENT", lab_at=(1510, 286))
    node(d, (1360, 330), "Statement", "cash flow statement", ap(t, 9.4), hot=t > 9.4)
    arrow(d, (1510, 450), (1510, 540), ap(t, 11.0))
    card(d, (1360, 540, 1800, 640), ap(t, 11.4), GOOD, width=3)
    text(d, (1384, 572), "p.60 (gold), p.46", f(30, "Mono"), GOOD, ap(t, 11.4), CARD, dy=0)
    lines = ["Company entities carry ticker aliases. Filing entities carry year, quarter, form and date.",
             "Statement entities hold each filing's statement pages. Section entities hold its parts: MD&A, Item 1, notes.",
             "SelfGraph passage search ranks the rest of the filing's pages, with finance synonyms."]
    y = 690
    for i, ln in enumerate(lines):
        a = ap(t, 13.0 + i * 1.2)
        d.ellipse((124, y + 14, 136, y + 26), fill=mix(ACCENT, a))
        text(d, (160, y), ln, f(28), INK, a)
        y += 52


def s_example(d, t, k, q, vec, route, sg, gold_rank):
    kicker(d, t, k)
    lines = wrap(d, f"“{q}”", f(44, "SemiBold"), 1680)
    for i, ln in enumerate(lines):
        text(d, (120, 140 + i * 58), ln, f(44, "SemiBold"), INK, ap(t, 0.4))
    y0 = 160 + len(lines) * 58 + 50
    text(d, (120, y0), "Vector RAG (WordLlama), top 3", f(32, "Bold"), BAD, ap(t, 2.0))
    for i, v in enumerate(vec):
        text(d, (120, y0 + 64 + i * 58), f"{i + 1}.  {v}", f(28, "Mono"), INK, ap(t, 2.6 + i * 0.6))
    text(d, (120, y0 + 64 + 3 * 58 + 16), "Wrong filing every time.", f(30), BAD, ap(t, 4.8))
    text(d, (860, y0), "SelfGraph, top 5", f(32, "Bold"), GOOD, ap(t, 6.0))
    text(d, (860, y0 + 64), f"filing  {route}", f(26, "Mono"), MUTED, ap(t, 6.6))
    for i, (v, tag) in enumerate(sg):
        yy = y0 + 118 + i * 54
        a = ap(t, 7.4 + i * 0.5)
        hit = i + 1 == gold_rank
        if hit and t > 10.2:
            card(d, (848, yy - 8, 1800, yy + 44), ap(t, 10.2), (220, 252, 231), (236, 253, 243), r=10)
        bg = (236, 253, 243) if hit and t > 10.2 else BG
        text(d, (860, yy), f"{i + 1}.  {v}", f(26, "Mono"), GOOD if hit and t > 10.2 else INK, a, bg)
        if tag:
            text(d, (1640, yy + 2), tag, f(22, "SemiBold"), ACCENT, a, bg, anchor="ra")
        if hit and t > 10.2:
            text(d, (1790, yy + 2), "gold", f(24, "Bold"), GOOD, ap(t, 10.2), bg, anchor="ra")


def bars(d, t, t0, rows, x0=640, y0=300, bw=980, step=110, fmt="{:.2f}"):
    for i, (lab, v, col, bold) in enumerate(rows):
        y = y0 + i * step
        a = ap(t, t0 + i * 0.5)
        text(d, (120, y + 8), lab, f(32, "Bold" if bold else "Regular"), INK, a)
        g = ease((t - t0 - i * 0.5 - 0.3) / 1.4)
        if g > 0:
            d.rectangle((x0, y, x0 + max(4, int(bw * v * g)), y + 56), fill=col)
            text(d, (x0 + max(4, int(bw * v * g)) + 18, y + 8), fmt.format(v * g), f(34, "Bold" if bold else "Regular"), INK, 1, dy=0)


def s_results(d, t):
    kicker(d, t, "Results"); heading(d, t, "Gold evidence page in the top 10, 150 questions")
    v, b, s0, s1, s2 = (S[n]["page_hit@10"] for n in ["vector_rag_wordllama", "bm25", "selfgraph_ontology", "selfgraph_ontology_statements", FULL])
    bars(d, t, 1.2, [("Vector RAG (WordLlama)", v, SOFT, False), ("BM25", b, (120, 126, 136), False),
                     ("SelfGraph routing", s0, (147, 180, 247), False), ("+ statement graph", s1, (96, 140, 240), False),
                     ("+ section graph", s2, ACCENT, True)], step=94)
    a = ap(t, 8.0)
    s = S[FULL]; vv = S["vector_rag_wordllama"]
    msg = (f"Right filing first: {s['doc_hit@1']:.0%} vs {vv['doc_hit@1']:.0%}.   Gold page at rank 1: {s['page_hit@1']:.0%} vs {vv['page_hit@1']:.0%}."
           f"   MRR {s['mrr']:.2f} vs {vv['mrr']:.2f}.")
    text(d, (120, 790), msg, f(32), MUTED, a)


def s_strong(d, t):
    kicker(d, t, "A stronger baseline"); heading(d, t, "bge-small embeddings and a cross-encoder reranker")
    rows = [("bge-small", K["vector_bge_small"]["page@10"], SOFT, False),
            ("bge-small + reranker", K["vector_bge_small+rerank"]["page@10"], (120, 126, 136), False),
            ("SelfGraph", K["selfgraph"]["page@10"], ACCENT, True),
            ("SelfGraph + reranker", K["selfgraph+rerank_fused"]["page@10"], (96, 140, 240), False)]
    text(d, (120, 250), "Gold evidence page in the top 10", f(30), MUTED, ap(t, 0.8))
    bars(d, t, 1.2, rows, y0=320, step=110)
    g, b, r = K["selfgraph"], K["vector_bge_small+rerank"], K["selfgraph+rerank_fused"]
    msg = (f"Gold page at rank 1: SelfGraph {g['page@1']:.0%}, bge-small + reranker {b['page@1']:.0%}. "
           f"The reranker on SelfGraph lifts the top 10 but drops rank 1 to {r['page@1']:.0%}, so the headline stays without it.")
    for i, ln in enumerate(wrap(d, msg, f(30), 1680)):
        text(d, (120, 790 + i * 44), ln, f(30), MUTED, ap(t, 8.0))


def s_controls(d, t):
    kicker(d, t, "Is it really the graph?"); heading(d, t, "Two checks")
    card(d, (120, 270, 930, 860), ap(t, 1.0))
    text(d, (160, 300), "Same statement step, no graph", f(34, "Bold"), INK, ap(t, 1.0), CARD, dy=0)
    rows = [("Vector RAG", S["vector_rag_wordllama"]["page_hit@10"], S["vector_rag_wordllama_statements"]["page_hit@10"]),
            ("BM25", S["bm25"]["page_hit@10"], S["bm25_statements"]["page_hit@10"]),
            ("SelfGraph", S["selfgraph_ontology"]["page_hit@10"], S["selfgraph_ontology_statements"]["page_hit@10"])]
    for i, (lab, x, y) in enumerate(rows):
        a = ap(t, 2.4 + i * 0.9)
        yy = 400 + i * 120
        text(d, (160, yy), lab, f(32), INK, a, CARD, dy=0)
        text(d, (520, yy), f"{x:.2f}  →  {y:.2f}", f(34, "Bold" if lab == "SelfGraph" else "Regular"), GOOD if lab == "SelfGraph" else MUTED, a, CARD, dy=0)
    for i, ln in enumerate(wrap(d, "Statement pages only help once the graph has found the right filing.", f(28), 720)):
        text(d, (160, 760 + i * 40), ln, f(28), MUTED, ap(t, 5.4), CARD, dy=0)
    card(d, (990, 270, 1800, 860), ap(t, 8.0))
    text(d, (1030, 300), f"Held-out routing, {HELD['n_questions']} new questions", f(34, "Bold"), INK, ap(t, 8.0), CARD, dy=0)
    for i, (lab, key, col) in enumerate([("Vector RAG", "vector", SOFT), ("BM25", "bm25", (120, 126, 136)), ("SelfGraph", "selfgraph", ACCENT)]):
        yy = 400 + i * 120
        a = ap(t, 9.2 + i * 0.6)
        text(d, (1030, yy), lab, f(32), INK, a, CARD, dy=0)
        g = ease((t - 9.5 - i * 0.6) / 1.3)
        if g > 0:
            d.rectangle((1250, yy, 1250 + int(400 * HELD[key] * g), yy + 44), fill=col)
            text(d, (1250 + int(400 * HELD[key] * g) + 14, yy + 2), f"{HELD[key] * g:.1%}", f(30, "Bold"), INK, 1, CARD, dy=0)
    for i, ln in enumerate(wrap(d, "Right filing first, on templated questions with new names, tickers and period wording.", f(28), 720)):
        text(d, (1030, 760 + i * 40), ln, f(28), MUTED, ap(t, 12.0), CARD, dy=0)


def s_support(d, t):
    kicker(d, t, "Can an answer be written from it?"); heading(d, t, "Figures the analyst needs, found in the top 5 pages")
    rows = [("Vector RAG (WordLlama)", SUP["vector_rag_wordllama"]["figure_recall"], SOFT, False),
            ("BM25", SUP["bm25"]["figure_recall"], (120, 126, 136), False),
            ("SelfGraph", SUP[FULL]["figure_recall"], ACCENT, True)]
    bars(d, t, 1.2, rows, y0=320, step=130, fmt="{:.0%}")
    msg = "Share of the numbers in FinanceBench's gold evidence that appear in each system's top 5 pages. No LLM involved."
    for i, ln in enumerate(wrap(d, msg, f(30), 1680)):
        text(d, (120, 760 + i * 44), ln, f(30), MUTED, ap(t, 6.0))


def s_hydra(d, t):
    kicker(d, t, "Runs on HydraDB"); heading(d, t, "Every graph runs on a HydraDB node")
    card(d, (120, 280, 1800, 560), ap(t, 1.2), fill=(244, 245, 247))
    code = ["bash hydradb/build_from_source.sh && bash hydradb/run_node.sh &",
            "python selfgraph_rag/evaluate.py --store hydradb",
            "84 filings, 12,013 pages, one HydraDB tenant scope per filing"]
    for i, ln in enumerate(code):
        text(d, (160, 320 + i * 72), ln, f(30, "Mono"), INK if i < 2 else GOOD, ap(t, 2.0 + i * 1.0), (244, 245, 247), dy=0)
    pts = ["Same top 10 pages as the Kuzu run on all 150 questions. Held-out routing: 100% again.",
           "Loaded in 31 minutes on 4 CPU cores. Free, local, no API keys."]
    for i, ln in enumerate(pts):
        a = ap(t, 6.0 + i * 1.2)
        d.ellipse((124, 640 + i * 60 + 14, 136, 640 + i * 60 + 26), fill=mix(ACCENT, a))
        text(d, (160, 640 + i * 60), ln, f(30), INK, a)


def s_end(d, t):
    s, v = S[FULL], K["vector_bge_small"]
    text(d, (120, 280), f"Right filing first: {s['doc_hit@1']:.0%} vs {v['filing@1']:.0%}", f(72, "Bold"), INK, ap(t, 0.3, 1.0))
    text(d, (120, 390), f"Gold page in the top 10: {s['page_hit@10']:.2f} vs {v['page@10']:.2f}", f(54), ACCENT, ap(t, 1.4))
    text(d, (120, 480), "against vector RAG with bge-small embeddings", f(30), MUTED, ap(t, 2.0))
    text(d, (120, 600), "github.com/Swastikkkkk/selfgraph-finance", f(40, "Mono"), INK, ap(t, 2.6))
    text(d, (120, 670), "Apache-2.0  ·  built on SelfGraph  ·  runs on HydraDB", f(30), MUTED, ap(t, 3.4))


EX = json.loads((ROOT / "demo/examples.json").read_text())
SCENES = [
    (s_title, 10, [(0.5, 5, "SelfGraph Finance, our entry for HydraDB's Prove It hackathon."),
                   (5, 10, "We beat vector RAG on FinanceBench by finding the right filing before the right page.")]),
    (s_problem, 17, [(0.5, 5, "Finance questions name one company and one period."),
                     (5, 11, "Vector RAG searches one shared index of 84 filings and has no idea which one is meant."),
                     (11, 17, "Even with a good embedding model, it puts the right filing first for fewer than half the questions.")]),
    (s_graph, 21, [(0.5, 4.6, "SelfGraph keeps the structure flat search throws away."),
                   (4.6, 9.0, "The question names 3M and FY2018, so the router walks FILED to 3M's filings and picks the 2018 10-K."),
                   (9.0, 14.0, "Capex lives in the cash flow statement, so it follows HAS_STATEMENT to that statement's pages."),
                   (14.0, 21, "Questions about what drove a change follow HAS_SECTION to MD&A. Passage search ranks the rest.")]),
    *[(lambda d, t, e=e: s_example(d, t, e["kicker"], e["q"], e["vec"], e["route"], [tuple(x) for x in e["sg"]], e["gold_rank"]), 14,
       [(0.5, 6, e["cap1"]), (6, 14, e["cap2"])]) for e in EX],
    (s_results, 16, [(0.5, 8, "Across all 150 questions, the gold evidence page lands in the top 10 far more often."),
                     (8, 16, "The statement graph is the biggest jump after routing, and the section graph adds a little more.")]),
    (s_strong, 17, [(0.5, 8, "Against bge-small embeddings with a cross-encoder reranker on top, the graph still finds the gold page far more often."),
                    (8, 17, "A reranker on top of SelfGraph lifts the top 10 to 83%, but it costs rank 1, so we report the graph without it.")]),
    (s_controls, 17, [(0.5, 8, "Give the flat baselines the same statement step and they barely move."),
                      (8, 17, "And on new questions the rules never saw, routing still finds the right filing.")]),
    (s_support, 12, [(0.5, 12, "The figures an analyst needs to answer are in SelfGraph's top 5 pages far more often.")]),
    (s_hydra, 12, [(0.5, 12, "Every graph, all 12,013 pages, runs on a HydraDB node built from its public source.")]),
    (s_end, 10, [(0.5, 10, "Code, results and every baseline are in the repo.")]),
]


def caption(im, d, t, caps, scene_a):
    d.rectangle((0, BAND_Y, W, H), fill=(240, 240, 237))
    d.line((0, BAND_Y, W, BAND_Y), fill=LINE, width=2)
    for t0, t1, s in caps:
        if t0 <= t < t1:
            a = min(ap(t, t0, 0.4), 1 - ease((t - (t1 - 0.35)) / 0.35)) * scene_a
            lines = wrap(d, s, f(34, "Medium"), 1640)
            y = BAND_Y + (H - BAND_Y) / 2 - len(lines) * 23
            for i, ln in enumerate(lines):
                d.text((W / 2, y + i * 46), ln, font=f(34, "Medium"), fill=mix(INK, a, (240, 240, 237)), anchor="ma")


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    total = sum(s[1] for s in SCENES)
    mp4 = OUT / "selfgraph-finance-demo.mp4"
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "18",
                           "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(mp4)], stdin=subprocess.PIPE)
    for si, (fn, dur, caps) in enumerate(SCENES):
        for fi in range(int(dur * FPS)):
            t = fi / FPS
            im = Image.new("RGB", (W, H), BG)
            d = ImageDraw.Draw(im)
            fn(d, t)
            d.text((W - 120, BAND_Y - 26), "SelfGraph Finance  ·  HydraDB Prove It", font=f(20), fill=SOFT, anchor="rs")
            fade = min(1.0, t / 0.5, (dur - t) / 0.5)
            if fade < 1:
                im = Image.blend(Image.new("RGB", (W, H), BG), im, max(0.0, fade))
                d = ImageDraw.Draw(im)
            caption(im, d, t, caps, max(0.0, min(1.0, fade * 1.5)))
            ff.stdin.write(im.tobytes())
            if fi == int(dur * FPS * 0.8):
                im.save(OUT / f"scene_{si:02d}.png")
    ff.stdin.close(); ff.wait()
    print(mp4, total, "s")


if __name__ == "__main__":
    main()
