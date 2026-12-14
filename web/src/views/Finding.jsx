// The short moment between asking and the answer: the question, then company, report, place and page
// lighting up in turn with what was actually found. Calls onDone when the last step lands.
import { useEffect } from "react";
import { motion } from "motion/react";
import { LuBuilding2, LuCalendarDays, LuSheet, LuFileText, LuCheck } from "react-icons/lu";
import { TYPE_LABEL } from "../lib/data.js";
import { whyLabel } from "../lib/present.js";
import { cn } from "../lib/utils.js";

const STEP = 0.32;

export default function Finding({ question, res, catalog, onDone }) {
  const meta = res && catalog?.filings.find((f) => f.doc === res.docs[0]);
  const top = res?.ranked[0];
  const steps = [
    { i: LuBuilding2, k: "Company", v: meta?.company || res?.company },
    { i: LuCalendarDays, k: "Report", v: meta && `${meta.fiscal_year ?? ""} ${TYPE_LABEL[meta.doc_type] || ""}`.trim() },
    { i: LuSheet, k: "Where", v: top && whyLabel(top.why).text.replace("Passage match", "Best passage") },
    { i: LuFileText, k: "Page", v: top && `Page ${top.page + 1}` },
  ];

  useEffect(() => {
    if (!res) return;
    const t = setTimeout(onDone, (0.25 + STEP * steps.length) * 1000 + 450);
    return () => clearTimeout(t);
  }, [res]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center py-10 text-center">
      <motion.p initial={{ opacity: 0, y: 10, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ duration: 0.4 }}
        className="max-w-[560px] text-xl font-medium leading-snug tracking-tight text-zinc-50 sm:text-2xl">
        {question}
      </motion.p>
      <ol className="mt-9 w-full max-w-[360px] space-y-2 text-left">
        {steps.map((s, k) => {
          const d = 0.25 + k * STEP;
          return (
            <motion.li key={s.k} initial={{ opacity: 0.25, x: -8 }} animate={res ? { opacity: 1, x: 0 } : { opacity: 0.25, x: -8 }}
              transition={{ delay: res ? d : 0, duration: 0.28, ease: "easeOut" }}
              className={cn("flex items-center gap-3 rounded-xl border px-3.5 py-2.5", k === steps.length - 1 ? "border-[#0a84ff]/40 bg-accent-soft/40" : "border-line bg-panel")}>
              <s.i className={cn("h-4 w-4 shrink-0", k === steps.length - 1 ? "text-[#0a84ff]" : "text-zinc-400")} />
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] uppercase tracking-wide text-zinc-500">{s.k}</span>
                <span className="block truncate text-sm font-medium text-zinc-100">{res ? s.v || "Found" : "Looking"}</span>
              </span>
              {res && (
                <motion.span initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: d + 0.18, type: "spring", stiffness: 400, damping: 22 }}
                  className="flex h-5 w-5 items-center justify-center rounded-full bg-[#0a84ff] text-white">
                  <LuCheck className="h-3 w-3" />
                </motion.span>
              )}
            </motion.li>
          );
        })}
      </ol>
    </div>
  );
}
