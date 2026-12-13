"""Render the demo video (about 2.5 minutes) from slides. Needs Pillow and ffmpeg.

All numbers and retrieval outputs below are copied from results/*.json and selfgraph_rag/ask.py runs.
Page numbers are shown 1-indexed, as in a PDF viewer.
"""
import subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

W, H = 1920, 1080
BG, INK, MUTED, LINE = "#FAFAF8", "#1F2328", "#6B7280", "#E5E7EB"
ACCENT, BAD, GOOD = "#2563EB", "#B91C1C", "#15803D"
FD = "/usr/share/fonts/opentype/inter/"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "demo/build")


def f(size, w="Regular"):
    return ImageFont.truetype(f"{FD}Inter-{w}.otf", size)


def mono(size):
    return ImageFont.truetype(MONO, size)


def canvas(kicker=None):
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    if kicker:
        d.text((120, 90), kicker.upper(), font=f(26, "SemiBold"), fill=ACCENT)
    d.text((W - 120, H - 70), "SelfGraph Finance  ·  HydraDB Prove It", font=f(22), fill=MUTED, anchor="rs")
    return im, d


def wrap(d, text, font, width):
    out, line = [], ""
    for w in text.split():
        t = (line + " " + w).strip()
        if d.textlength(t, font=font) <= width:
            line = t
        else:
            out.append(line); line = w
    out.append(line)
    return out


def para(d, xy, text, font, fill=INK, width=1680, gap=1.35):
    x, y = xy
    for ln in wrap(d, text, font, width):
        d.text((x, y), ln, font=font, fill=fill)
        y += int(font.size * gap)
    return y


def title():
    im, d = canvas()
    d.text((120, 380), "SelfGraph Finance", font=f(96, "Bold"), fill=INK)
    para(d, (120, 520), "Beating vector RAG on FinanceBench by routing every question through a company → filing graph first.", f(44), MUTED, 1500)
    d.text((120, 760), "Built on SelfGraph  ·  Benchmark: FinanceBench (150 questions, 84 SEC filings)", font=f(30), fill=MUTED)
    return im


def problem():
    im, d = canvas("The problem")
    d.text((120, 170), "Finance questions are pinned to one company and one period", font=f(56, "Bold"), fill=INK)
    d.rounded_rectangle((120, 320, 1800, 440), 16, fill="#FFFFFF", outline=LINE, width=2)
    d.text((160, 352), "“What is the FY2018 capital expenditure amount for 3M?”", font=f(42), fill=INK)
    y = para(d, (120, 510), "A flat vector index over 12,013 filing pages does not know which filing a question is about. "
             "It finds the right line item in the wrong year, or the wrong company.", f(38))
    d.text((120, y + 50), "21%", font=f(120, "Bold"), fill=BAD)
    para(d, (420, y + 80), "of questions: vector RAG puts the right filing first.", f(40), INK, 1300)
    return im


def example(kicker, q, miss, route, hits, gold):
    im, d = canvas(kicker)
    y = para(d, (120, 170), f"“{q}”", f(46, "SemiBold"), INK, 1680, 1.3)
    y += 40
    col = [(120, "Vector RAG, top 3", BAD), (860, "SelfGraph, top 5", GOOD)]
    for x, h, c in col:
        d.text((x, y), h, font=f(34, "Bold"), fill=c)
    y0 = y + 70
    for i, m in enumerate(miss):
        d.text((120, y0 + i * 62), f"{i+1}.  {m}", font=mono(30), fill=INK)
    d.text((120, y0 + 3 * 62 + 20), "Wrong filing every time.", font=f(32), fill=BAD)
    d.text((860, y0), f"routed to  {route}", font=mono(28), fill=MUTED)
    for i, h in enumerate(hits):
        yy = y0 + 60 + i * 56
        isgold = h.endswith(gold)
        if isgold:
            d.rounded_rectangle((850, yy - 8, 1800, yy + 46), 10, fill="#ECFDF3")
        d.text((860, yy), f"{i+1}.  {h}", font=mono(28), fill=GOOD if isgold else INK)
        if isgold:
            d.text((1790, yy + 2), "gold page", font=f(26, "SemiBold"), fill=GOOD, anchor="ra")
    return im


def how():
    im, d = canvas("How it works")
    d.text((120, 170), "Find the filing first, then the page", font=f(56, "Bold"), fill=INK)
    boxes = [("Question", "names a company\nand a period"), ("Catalog graph", "Company → Filing\nlinked by FILED"),
             ("Filing graph", "one SelfGraph graph\nper filing"), ("Cited pages", "DOC#page, ranked\nwith synonyms")]
    bw, gap, top = 370, 66, 340
    for i, (h, s) in enumerate(boxes):
        x = 120 + i * (bw + gap)
        d.rounded_rectangle((x, top, x + bw, top + 230), 18, fill="#FFFFFF", outline=ACCENT if i in (1, 2) else LINE, width=3)
        d.text((x + 30, top + 30), h, font=f(36, "Bold"), fill=INK)
        d.multiline_text((x + 30, top + 100), s, font=f(28), fill=MUTED, spacing=12)
        if i < 3:
            ax = x + bw + 8
            d.line((ax, top + 115, ax + gap - 16, top + 115), fill=MUTED, width=4)
            d.polygon([(ax + gap - 16, top + 105), (ax + gap - 4, top + 115), (ax + gap - 16, top + 125)], fill=MUTED)
    pts = ["Company entities carry ticker aliases (JNJ, J&J, KO…). Filing entities carry fiscal year, quarter, form and date.",
           "The router walks FILED to the company's filings and ranks them by the period asked about. No period named: the latest filing.",
           "LLM-free extraction, no API keys. Embedded Kuzu by default, or one HydraDB node with --store hydradb."]
    y = 640
    for p in pts:
        d.ellipse((124, y + 16, 138, y + 30), fill=ACCENT)
        y = para(d, (165, y), p, f(32), INK, 1630) + 24
    return im


def results():
    im, d = canvas("Results")
    d.text((120, 170), "150 questions, one shared index of 12,013 pages", font=f(52, "Bold"), fill=INK)
    hdr = ["System", "right filing @1", "gold page @5", "gold page @10", "MRR"]
    rows = [("Vector RAG", ".21", ".07", ".10", ".06", False), ("BM25", ".27", ".11", ".14", ".08", False),
            ("BM25 + finance synonyms", ".21", ".08", ".11", ".06", False), ("SelfGraph routing", ".89", ".33", ".45", ".24", False),
            ("SelfGraph routing + synonyms", ".89", ".43", ".61", ".29", True)]
    xs = [120, 900, 1180, 1440, 1700]
    y = 320
    for x, h in zip(xs, hdr):
        d.text((x, y), h, font=f(28, "SemiBold"), fill=MUTED)
    y += 60
    d.line((120, y, 1800, y), fill=LINE, width=2)
    for r in rows:
        y += 22
        if r[-1]:
            d.rounded_rectangle((105, y - 10, 1815, y + 62), 12, fill="#EEF4FF")
        for i, (x, v) in enumerate(zip(xs, r[:5])):
            d.text((x, y), v, font=f(38, "Bold" if r[-1] else "Regular"), fill=ACCENT if r[-1] and i else INK)
        y += 62
        d.line((120, y + 8, 1800, y + 8), fill=LINE, width=1)
    para(d, (120, y + 60), "Gold page in the top 10: 0.61 vs 0.10 for vector RAG. The synonyms only help inside the routed filing; in a flat index they hurt.", f(32), MUTED, 1680)
    return im


def bytype():
    im, d = canvas("Where the gap is")
    d.text((120, 170), "Gold page in the top 10, by question type", font=f(52, "Bold"), fill=INK)
    groups = [("Metrics questions", [0, 0, .74]), ("Domain questions", [.04, .12, .56]), ("Novel questions", [.26, .30, .52])]
    names, cols = ["Vector RAG", "BM25", "SelfGraph"], ["#9CA3AF", "#6B7280", ACCENT]
    x0, bw = 560, 1100
    y = 310
    for g, vals in groups:
        d.text((120, y + 40), g, font=f(36, "SemiBold"), fill=INK)
        for i, v in enumerate(vals):
            yy = y + i * 52
            d.rectangle((x0, yy, x0 + max(4, int(bw * v)), yy + 38), fill=cols[i])
            d.text((x0 + max(4, int(bw * v)) + 16, yy + 2), f"{v:.2f}", font=f(30, "Bold" if i == 2 else "Regular"), fill=INK)
        y += 210
    lx = 560
    for n, c in zip(names, cols):
        d.rectangle((lx, 955, lx + 28, 983), fill=c)
        d.text((lx + 40, 952), n, font=f(28), fill=MUTED)
        lx += 300
    return im


def notes():
    im, d = canvas("Honest notes")
    d.text((120, 170), "What this does and does not show", font=f(56, "Bold"), fill=INK)
    pts = ["These are retrieval metrics. Answer accuracy with an LLM on top is not measured yet.",
           "The dense baseline here is a small offline embedder (WordLlama). The bge-small baseline script is in the repo.",
           "Routing rules were tuned on this set's misses, with no per-question logic.",
           "Everything runs free on a laptop CPU: no API keys, no LLM calls. The graph builds in about 9 minutes."]
    y = 330
    for p in pts:
        d.ellipse((124, y + 18, 138, y + 32), fill=ACCENT)
        y = para(d, (165, y), p, f(36), INK, 1630) + 40
    return im


def end():
    im, d = canvas()
    d.text((120, 400), "Right filing first: 89% vs 21%", font=f(72, "Bold"), fill=INK)
    d.text((120, 510), "Gold page in the top 10: 0.61 vs 0.10", font=f(52), fill=ACCENT)
    d.text((120, 680), "github.com/Swastikkkkk/selfgraph-finance", font=mono(38), fill=INK)
    d.text((120, 750), "Apache-2.0  ·  built on SelfGraph", font=f(30), fill=MUTED)
    return im


SLIDES = [
    (title, 8),
    (problem, 15),
    (lambda: example("Example 1 · AMD", "What drove revenue change as of the FY22 for AMD?",
                     ["AMD_2015_10K p.9", "AMD_2015_10K p.3", "AMD_2015_10K p.3"], "AMD_2022_10K",
                     ["AMD_2022_10K p.50", "AMD_2022_10K p.68", "AMD_2022_10K p.74", "AMD_2022_10K p.43", "AMD_2022_10K p.48"], "p.43"), 16),
    (lambda: example("Example 2 · Corning", "How much has the effective tax rate of Corning changed between FY2021 and FY2022?",
                     ["AES_2022_10K p.193", "CVSHEALTH_2022_10K p.162", "AMCOR_2023_10K p.93"], "CORNING_2022_10K",
                     ["CORNING_2022_10K p.26", "CORNING_2022_10K p.24", "CORNING_2022_10K p.26", "CORNING_2022_10K p.32", "CORNING_2022_10K p.77"], "p.24"), 15),
    (lambda: example("Example 3 · Johnson & Johnson", "Did JnJ's net earnings as a percent of sales increase in Q2 of FY2023 compared to Q2 of FY2022?",
                     ["Pfizer_2023Q2_10Q p.15", "MGMRESORTS_2022Q4_EARNINGS p.2", "Pfizer_2023Q2_10Q p.51"], "JOHNSON_JOHNSON_2023Q2_EARNINGS",
                     ["JOHNSON_JOHNSON_2023Q2_EARNINGS p.1", "JOHNSON_JOHNSON_2023Q2_EARNINGS p.10", "JOHNSON_JOHNSON_2023Q2_EARNINGS p.11", "JOHNSON_JOHNSON_2023Q2_EARNINGS p.12", "JOHNSON_JOHNSON_2023Q2_EARNINGS p.2"], "p.10"), 15),
    (how, 20),
    (results, 20),
    (bytype, 15),
    (notes, 16),
    (end, 9),
]


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    clips = []
    for i, (fn, dur) in enumerate(SLIDES):
        png = OUT / f"slide_{i:02d}.png"
        fn().save(png)
        clip = OUT / f"clip_{i:02d}.mp4"
        vf = f"fade=t=in:st=0:d=0.6:color=0xFAFAF8,fade=t=out:st={dur-0.6}:d=0.6:color=0xFAFAF8,format=yuv420p"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-loop", "1", "-t", str(dur), "-i", str(png), "-vf", vf,
                        "-r", "30", "-c:v", "libx264", "-preset", "medium", "-crf", "20", str(clip)], check=True)
        clips.append(clip)
    lst = OUT / "clips.txt"
    lst.write_text("".join(f"file '{c.resolve()}'\n" for c in clips))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy",
                    "-movflags", "+faststart", str(OUT / "selfgraph-finance-demo.mp4")], check=True)
    print(OUT / "selfgraph-finance-demo.mp4", sum(d for _, d in SLIDES), "s")


if __name__ == "__main__":
    main()
