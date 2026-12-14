// A source page opened from a fact: the filing page with the fact's label or topic marked.
import { useEffect, useRef, useState } from "react";
import { LuChevronLeft, LuChevronRight, LuFileText, LuX } from "react-icons/lu";
import { Button } from "../components/ui/button.jsx";
import { Badge } from "../components/ui/badge.jsx";
import { ScrollArea } from "../components/ui/scroll-area.jsx";
import { highlight } from "../lib/answer.js";
import { loadFiling } from "../lib/data.js";

const comma = (n) => Math.round(n).toLocaleString("en-US");
// The fact's number, as the page prints it (millions or thousands), and its label words.
function marked(text, at) {
  const words = (t, k) => highlight(t, at.mark || "").map((p, i) => (p.hit ? <mark key={k + i}>{p.w}</mark> : <span key={k + i}>{p.w}</span>));
  const num = at.value != null && [comma(at.value), comma(at.value * 1000)].find((n) => text.includes(n));
  if (!num) return words(text, "w");
  return text.split(num).flatMap((part, i) => (i ? [<mark key={"n" + i} className="ring-1 ring-accent">{num}</mark>, ...words(part, i + "-")] : words(part, "0-")));
}

export default function PageViewer({ at, catalog, onSelect, onClose }) {
  const vp = useRef(null);
  const [filing, setFiling] = useState(null);
  useEffect(() => {
    let live = true;
    setFiling(null);
    if (at) loadFiling(at.doc).then((f) => live && setFiling(f));
    return () => { live = false; };
  }, [at?.doc]);
  useEffect(() => {
    const el = vp.current;
    if (!el) return;
    el.scrollTop = 0;
    const m = el.querySelector("mark");
    if (m) el.scrollTop = Math.max(0, m.offsetTop - 80);
  }, [at?.doc, at?.page, at?.mark, filing]);

  if (!at) return <div className="flex h-full items-center justify-center p-8 text-center text-xs text-zinc-500">Pick a number or a risk to read the page it came from.</div>;
  const meta = catalog?.filings.find((f) => f.doc === at.doc);
  const n = filing?.pages.length || 0;
  const text = filing ? filing.pages[at.page] || "" : "";
  const go = (d) => onSelect({ ...at, page: Math.min(n - 1, Math.max(0, at.page + d)) });
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
        <LuFileText className="h-4 w-4 shrink-0 text-zinc-500" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-medium text-zinc-100">{at.name || meta?.name || at.doc}</div>
          <div className="text-2xs text-zinc-500">Page {at.page + 1}{n ? ` of ${n}` : ""}</div>
        </div>
        {at.tag && <Badge variant="accent">{at.tag}</Badge>}
        <Button variant="ghost" size="icon" onClick={() => go(-1)} disabled={!n || at.page === 0} aria-label="Previous page"><LuChevronLeft /></Button>
        <Button variant="ghost" size="icon" onClick={() => go(1)} disabled={!n || at.page >= n - 1} aria-label="Next page"><LuChevronRight /></Button>
        {onClose && <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close page"><LuX /></Button>}
      </div>
      <ScrollArea className="min-h-0 flex-1" viewportRef={vp}>
        <div className="page-text px-5 py-4 font-mono text-[11.5px] leading-[1.7] text-zinc-400">
          {!filing ? "Loading page" : marked(text, at)}
        </div>
      </ScrollArea>
    </div>
  );
}
