// The source page, full text, with the question's terms marked. Scrolls to the first match.
import { useEffect, useRef } from "react";
import { LuChevronLeft, LuChevronRight, LuFileText } from "react-icons/lu";
import { Button } from "../components/ui/button.jsx";
import { Badge } from "../components/ui/badge.jsx";
import { ScrollArea } from "../components/ui/scroll-area.jsx";
import { highlight } from "../lib/answer.js";
import { expand } from "../lib/retrieval.js";
import { whyLabel } from "../lib/present.js";

export default function Viewer({ res, catalog, selected, onSelect }) {
  const vp = useRef(null);
  const filing = selected && res?.filings[selected.doc];
  const meta = selected && catalog?.filings.find((f) => f.doc === selected.doc);
  const rank = selected ? res.ranked.slice(0, 10).findIndex((h) => h.doc === selected.doc && h.page === selected.page) : -1;
  const text = filing ? filing.pages[selected.page] || "" : "";

  useEffect(() => {
    const el = vp.current;
    if (!el) return;
    el.scrollTop = 0;
    const m = el.querySelector("mark");
    if (m) el.scrollTop = Math.max(0, m.offsetTop - 80);
  }, [selected?.doc, selected?.page, res]);

  if (!selected || !filing) {
    return <div className="flex h-full items-center justify-center p-8 text-center text-xs text-zinc-500">Pick a cited page to read it here.</div>;
  }
  const n = filing.pages.length;
  const go = (d) => onSelect({ doc: selected.doc, page: Math.min(n - 1, Math.max(0, selected.page + d)) });
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
        <LuFileText className="h-4 w-4 shrink-0 text-zinc-500" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-medium text-zinc-100">{meta?.name || selected.doc}</div>
          <div className="text-2xs text-zinc-500">Page {selected.page + 1} of {n}</div>
        </div>
        {rank >= 0 ? <Badge variant="accent">Cited #{rank + 1} · {whyLabel(res.ranked[rank].why).text}</Badge> : <Badge variant="outline">Not cited</Badge>}
        <Button variant="ghost" size="icon" onClick={() => go(-1)} disabled={selected.page === 0} aria-label="Previous page"><LuChevronLeft /></Button>
        <Button variant="ghost" size="icon" onClick={() => go(1)} disabled={selected.page >= n - 1} aria-label="Next page"><LuChevronRight /></Button>
      </div>
      <ScrollArea className="min-h-0 flex-1" viewportRef={vp}>
        <div className="page-text px-5 py-4 font-mono text-[11.5px] leading-[1.7] text-zinc-400">
          {highlight(text, expand(res.question)).map((p, i) => (p.hit ? <mark key={i}>{p.w}</mark> : <span key={i}>{p.w}</span>))}
        </div>
      </ScrollArea>
    </div>
  );
}
