// The path the graph took: Company -> Filing -> Statement / Section -> Page. Edges draw in with GSAP.
import { useLayoutEffect, useMemo, useRef } from "react";
import gsap from "gsap";
import { whyLabel, trunc } from "../lib/present.js";

const COLS = [{ x: 0, w: 150 }, { x: 196, w: 176 }, { x: 418, w: 170 }, { x: 634, w: 126 }];
const ROW = 38, TOP = 8;

function edge(a, b) {
  const x1 = a.x + a.w, y1 = a.y, x2 = b.x, y2 = b.y, mx = (x1 + x2) / 2;
  return `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
}

export default function RouteGraph({ res, catalog, selected, onSelect }) {
  const ref = useRef(null);
  const top = res.ranked.slice(0, 5);
  const filing = catalog.filings.find((f) => f.doc === res.docs[0]);
  const height = TOP * 2 + top.length * ROW;

  const g = useMemo(() => {
    const mid = height / 2;
    const company = { x: COLS[0].x, w: COLS[0].w, y: mid, h: 44, label: "Company", value: res.company || "Any company", sub: res.routedBy === "picked" ? "you picked it" : res.routedBy === "search" ? "searched all filings" : "named in question" };
    const docNodes = {};
    const docs = [...new Set(top.map((h) => h.doc))];
    docs.forEach((d, i) => {
      const f = catalog.filings.find((x) => x.doc === d);
      const y = docs.length === 1 ? mid : TOP + 22 + i * ((height - 2 * TOP - 44) / Math.max(1, docs.length - 1));
      docNodes[d] = { x: COLS[1].x, w: COLS[1].w, y, h: 44, label: "Filing", value: f ? f.name : d, sub: f ? `${f.n_pages} pages` : "" };
    });
    const needKeys = [];
    top.forEach((h) => { const k = h.doc + "|" + whyLabel(h.why).key; if (!needKeys.includes(k)) needKeys.push(k); });
    const needs = {};
    const span = height - 2 * TOP;
    needKeys.forEach((k, i) => {
      const [doc, key] = k.split("|");
      const w = whyLabel(key === "passage" ? null : key);
      needs[k] = { x: COLS[2].x, w: COLS[2].w, y: TOP + (span * (i + 0.5)) / needKeys.length, h: 28, label: w.kind, value: w.text, doc };
    });
    const pages = top.map((h, i) => ({ x: COLS[3].x, w: COLS[3].w, y: TOP + ROW * i + ROW / 2, h: 28, rank: i, h0: h, need: h.doc + "|" + whyLabel(h.why).key }));
    return { company, docNodes, needs, pages };
  }, [res, catalog]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const paths = [...el.querySelectorAll("[data-edge]")];
    paths.forEach((p) => { const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
    const tl = gsap.timeline();
    for (let c = 0; c < 4; c++) {
      tl.fromTo(el.querySelectorAll(`[data-col="${c}"]`), { opacity: 0, x: -6 }, { opacity: 1, x: 0, duration: 0.3, stagger: 0.05, ease: "power2.out" }, c * 0.32);
      if (c < 3) tl.to(el.querySelectorAll(`[data-edge="${c}"]`), { strokeDashoffset: 0, duration: 0.32, stagger: 0.04, ease: "power1.inOut" }, c * 0.32 + 0.15);
    }
    // a pulse walks the route to the top page: company, filing, statement or section, page
    const route = [0, 1, 2].map((i) => el.querySelector(`[data-route="${i}"]`)).filter(Boolean);
    const dot = el.querySelector("[data-dot]");
    if (route.length === 3 && dot) {
      const lens = route.map((p) => p.getTotalLength()), total = lens.reduce((a, b) => a + b, 0);
      const o = { t: 0 };
      tl.set(dot, { opacity: 1 }, 1.3).to(o, {
        t: 1, duration: 1.4, ease: "power1.inOut", repeat: -1, repeatDelay: 1.2,
        onUpdate() {
          let d = o.t * total, i = 0;
          while (i < 2 && d > lens[i]) { d -= lens[i]; i++; }
          const pt = route[i].getPointAtLength(Math.min(d, lens[i]));
          dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y);
        },
      }, 1.3);
    }
    return () => tl.kill();
  }, [g]);

  const sel = selected ? selected.doc + "#" + selected.page : "";
  const first = g.pages[0];
  const routeNeed = first && g.needs[first.need];
  const Node = ({ n, col, children, onClick, active }) => (
    <g transform={`translate(${n.x},${n.y - n.h / 2})`}><g data-col={col} onClick={onClick} className={onClick ? "cursor-pointer" : undefined}>
      <rect width={n.w} height={n.h} rx="7" className={active ? "fill-[#0a84ff]/15 stroke-[#0a84ff]" : "fill-[#161618] stroke-white/10"} strokeWidth="1" />
      {children}
    </g></g>
  );

  return (
    <svg ref={ref} viewBox={`0 0 760 ${height}`} className="w-full select-none" role="img" aria-label="Graph path from company to cited pages">
      <g fill="none" strokeWidth="1.25">
        {Object.entries(g.docNodes).map(([doc, d], i) => <path key={"e0" + i} data-edge="0" data-route={first && first.h0.doc === doc ? "0" : undefined} d={edge(g.company, d)} className="stroke-zinc-600" />)}
        {Object.values(g.needs).map((n, i) => <path key={"e1" + i} data-edge="1" data-route={n === routeNeed ? "1" : undefined} d={edge(g.docNodes[n.doc], n)} className="stroke-zinc-600" />)}
        {g.pages.map((p) => {
          const on = sel === p.h0.doc + "#" + p.h0.page;
          return <path key={"e2" + p.rank} data-edge="2" data-route={p.rank === 0 ? "2" : undefined} d={edge(g.needs[p.need], p)} className={on ? "stroke-[#0a84ff]" : "stroke-zinc-600"} />;
        })}
      </g>
      <circle data-dot r="3.5" cx="0" cy="0" opacity="0" className="fill-[#0a84ff]" />
      <Node n={g.company} col={0}>
        <text x="10" y="17" className="fill-zinc-500 text-[9.5px] uppercase tracking-wider">{g.company.label}</text>
        <text x="10" y="33" className="fill-zinc-100 text-[12.5px] font-medium">{trunc(g.company.value, 20)}</text>
      </Node>
      {Object.values(g.docNodes).map((d, i) => (
        <Node key={"d" + i} n={d} col={1}>
          <text x="10" y="17" className="fill-zinc-500 text-[9.5px] uppercase tracking-wider">{d.label} · {d.sub}</text>
          <text x="10" y="33" className="fill-zinc-100 text-[12.5px] font-medium">{trunc(d.value, 24)}</text>
        </Node>
      ))}
      {Object.values(g.needs).map((n, i) => (
        <Node key={"n" + i} n={n} col={2}>
          <circle cx="11" cy="14" r="3" className={n.label === "passage" ? "fill-zinc-500" : "fill-[#0a84ff]"} />
          <text x="21" y="18" className="fill-zinc-200 text-[11.5px]">{trunc(n.value, 23)}</text>
        </Node>
      ))}
      {g.pages.map((p) => {
        const on = sel === p.h0.doc + "#" + p.h0.page;
        return (
          <Node key={"p" + p.rank} n={p} col={3} active={on} onClick={() => onSelect({ doc: p.h0.doc, page: p.h0.page, rank: p.rank })}>
            <text x="10" y="18" className={on ? "fill-[#5aaeff] font-mono text-[10.5px]" : "fill-zinc-500 font-mono text-[10.5px]"}>#{p.rank + 1}</text>
            <text x="34" y="18" className="fill-zinc-100 text-[12px] font-medium">Page {p.h0.page + 1}</text>
          </Node>
        );
      })}
    </svg>
  );
}
