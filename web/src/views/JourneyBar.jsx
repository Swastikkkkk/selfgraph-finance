// The guide strip under the top bar on every page after home: where you are on the path, what this page is for,
// how to use it, and one clear button to the next step. First visit to a page in a session opens the guide.
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { LuArrowRight, LuArrowLeft, LuChevronDown, LuArrowUpRight, LuCompass } from "react-icons/lu";
import { JOURNEY, nextOf, prevOf, stepOf } from "../lib/journey.js";
import { cn } from "../lib/utils.js";

const seenKey = (k) => "sgf-guide-" + k;

export default function JourneyBar({ view }) {
  const cur = stepOf(view);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!cur) return;
    const seen = sessionStorage.getItem(seenKey(view));
    setOpen(!seen);
    sessionStorage.setItem(seenKey(view), "1");
  }, [view]);
  if (!cur) return null;
  const next = nextOf(view), prev = prevOf(view);

  return (
    <div className="shrink-0 border-b border-line bg-canvas">
      <div className="flex h-11 items-center gap-3 px-3 sm:px-4">
        <a href={"#/" + prev.key} aria-label={"Back to " + prev.title} className="hidden rounded-md p-1.5 text-zinc-500 hover:bg-white/[0.05] hover:text-zinc-200 sm:block"><LuArrowLeft className="h-3.5 w-3.5" /></a>
        <ol className="flex items-center gap-1" aria-label="Your path through the site">
          {JOURNEY.map((j) => (
            <li key={j.key}>
              <a href={"#/" + j.key} title={j.title} aria-current={j.key === view ? "step" : undefined}
                className={cn("flex h-6 items-center gap-1.5 rounded-full px-2 text-2xs transition-colors",
                  j.key === view ? "bg-white/[0.08] text-zinc-50" : j.step < cur.step ? "text-zinc-400 hover:text-zinc-100" : "text-zinc-600 hover:text-zinc-300")}>
                <span className={cn("flex h-4 w-4 items-center justify-center rounded-full border text-[10px] tabular-nums",
                  j.key === view ? "border-[#0a84ff] bg-[#0a84ff] text-white" : j.step < cur.step ? "border-zinc-500 text-zinc-300" : "border-zinc-700")}>{j.step}</span>
                <span className={cn(j.key === view ? "hidden sm:inline" : "hidden xl:inline")}>{j.title}</span>
              </a>
            </li>
          ))}
        </ol>
        <p className={cn("hidden min-w-0 flex-1 truncate text-xs text-zinc-500", !open && "lg:block")}>{cur.purpose}</p>
        {open && <span className="hidden flex-1 lg:block" />}
        <div className="ml-auto flex items-center gap-1.5">
          <button onClick={() => setOpen((o) => !o)} aria-expanded={open}
            className="flex h-7 items-center gap-1.5 rounded-md px-2 text-2xs text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100">
            <LuCompass className="h-3.5 w-3.5" /><span className="hidden sm:inline">How to use this page</span>
            <LuChevronDown className={cn("h-3 w-3 transition-transform", open && "rotate-180")} />
          </button>
          {next ? (
            <a href={"#/" + next.key} className="flex h-7 items-center gap-1.5 rounded-md bg-zinc-100 px-2.5 text-2xs font-medium text-zinc-900 hover:bg-white">
              <span className="hidden sm:inline">Next:</span> {next.title} <LuArrowRight className="h-3 w-3" />
            </a>
          ) : (
            <a href={cur.deeper.href} target="_blank" rel="noreferrer" className="flex h-7 items-center gap-1.5 rounded-md bg-zinc-100 px-2.5 text-2xs font-medium text-zinc-900 hover:bg-white">
              Source code <LuArrowUpRight className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
            <div className="grid gap-4 border-t border-line px-4 py-4 sm:px-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
              <div>
                <div className="text-2xs font-medium uppercase tracking-wider text-zinc-500">Step {cur.step} of {JOURNEY.length}</div>
                <p className="mt-1 max-w-2xl text-sm text-zinc-200">{cur.purpose}</p>
                <ol className="mt-3 flex flex-wrap gap-2">
                  {cur.how.map((h, i) => (
                    <li key={h} className="flex items-center gap-2 rounded-lg border border-line bg-panel px-3 py-1.5 text-xs text-zinc-300">
                      <span className="text-2xs tabular-nums text-zinc-500">{i + 1}</span>{h}
                    </li>
                  ))}
                </ol>
              </div>
              <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-end">
                <a href={cur.deeper.href} target={cur.deeper.external ? "_blank" : undefined} rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-zinc-300 hover:text-zinc-50">
                  Go deeper: {cur.deeper.label} {cur.deeper.external ? <LuArrowUpRight className="h-3 w-3" /> : <LuArrowRight className="h-3 w-3" />}
                </a>
                <button onClick={() => setOpen(false)} className="text-2xs text-zinc-500 hover:text-zinc-300">Got it, hide this</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
