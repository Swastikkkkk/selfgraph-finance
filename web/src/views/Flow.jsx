// The Ask page's picture of what just happened: question, company, report, table, page, each lighting up in turn.
import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { LuMessageSquareText, LuBuilding2, LuCalendarDays, LuSheet, LuFileText } from "react-icons/lu";
import { TYPE_LABEL } from "../lib/data.js";
import { whyLabel } from "../lib/present.js";
import { cn } from "../lib/utils.js";

export default function Flow({ res, catalog, onSelect }) {
  const ref = useRef(null);
  const meta = catalog?.filings.find((f) => f.doc === res.docs[0]);
  const top = res.ranked[0];
  const steps = [
    { i: LuMessageSquareText, k: "You asked", v: "Question" },
    { i: LuBuilding2, k: "Company", v: meta?.company || res.company || "Found" },
    { i: LuCalendarDays, k: "Report", v: meta ? `${meta.fiscal_year ?? ""} ${TYPE_LABEL[meta.doc_type] || ""}`.trim() : res.docs[0] },
    { i: LuSheet, k: "Where", v: top ? whyLabel(top.why).text.replace("Passage match", "Best passage") : "Search" },
    { i: LuFileText, k: "Page", v: top ? `p.${top.page + 1}` : "-", page: top && { doc: top.doc, page: top.page } },
  ];
  useLayoutEffect(() => {
    const el = ref.current;
    const q = (s) => el.querySelectorAll(s);
    const tl = gsap.timeline()
      .set(q("[data-n]"), { opacity: 0.3, y: 6 })
      .set(q("[data-l]"), { scaleX: 0 });
    steps.forEach((_, k) => {
      tl.to(q("[data-n]")[k], { opacity: 1, y: 0, duration: 0.22, ease: "power2.out" });
      if (k < steps.length - 1) tl.to(q("[data-l]")[k], { scaleX: 1, duration: 0.18, ease: "none" });
    });
    return () => tl.kill();
  }, [res]);
  return (
    <div ref={ref} className="mt-5 overflow-x-auto">
      <ol className="flex min-w-max items-center">
        {steps.map((s, k) => (
          <li key={s.k} className="flex items-center">
            <button data-n disabled={!s.page} onClick={() => s.page && onSelect(s.page)}
              className={cn("flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left",
                k === steps.length - 1 ? "border-[#0a84ff]/50 bg-accent-soft/50 hover:bg-accent-soft" : "border-line bg-panel", "disabled:cursor-default")}>
              <s.i className={cn("h-4 w-4", k === steps.length - 1 ? "text-[#0a84ff]" : "text-zinc-400")} />
              <span>
                <span className="block text-[10px] uppercase tracking-wide text-zinc-500">{s.k}</span>
                <span className="block max-w-[150px] truncate text-xs font-medium text-zinc-100">{s.v}</span>
              </span>
            </button>
            {k < steps.length - 1 && <span className="mx-1.5 h-px w-5 bg-white/[0.08] sm:w-7"><span data-l className="block h-px w-full origin-left bg-[#0a84ff]" /></span>}
          </li>
        ))}
      </ol>
    </div>
  );
}
