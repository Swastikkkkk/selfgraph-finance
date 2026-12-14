// Aceternity UI: Timeline. A line fills as the reader scrolls through the entries.
// Each view scrolls inside its own container, so progress is read from that container, not the window.
import { useEffect, useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";

export function Timeline({ data }) {
  const ref = useRef(null);
  const [height, setHeight] = useState(0);
  const progress = useMotionValue(0);
  const smooth = useSpring(progress, { stiffness: 120, damping: 30 });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeight(el.getBoundingClientRect().height));
    ro.observe(el);
    let scroller = el.parentElement;
    while (scroller && !/(auto|scroll)/.test(getComputedStyle(scroller).overflowY)) scroller = scroller.parentElement;
    const target = scroller || window;
    const on = () => {
      const r = el.getBoundingClientRect();
      const vh = scroller ? scroller.getBoundingClientRect().bottom : window.innerHeight;
      const p = (vh * 0.6 - r.top) / r.height;
      progress.set(Math.min(1, Math.max(0, p)));
    };
    on();
    target.addEventListener("scroll", on, { passive: true });
    return () => { ro.disconnect(); target.removeEventListener("scroll", on); };
  }, []);

  const lineHeight = useTransform(smooth, [0, 1], [0, height]);
  const lineOpacity = useTransform(smooth, [0, 0.05], [0, 1]);

  return (
    <div ref={ref} className="relative">
      {data.map((item) => (
        <div key={item.title} id={item.id} className="flex scroll-mt-24 justify-start pt-12 first:pt-0 md:gap-10 md:pt-24">
          <div className="sticky top-24 z-10 hidden max-w-xs self-start md:flex md:w-full md:flex-col lg:max-w-sm">
            <div className="absolute left-3 top-1 flex h-10 w-10 items-center justify-center rounded-full bg-canvas">
              <div className="h-3.5 w-3.5 rounded-full border border-zinc-600 bg-panel" />
            </div>
            <div className="pl-20">
              <div className="text-2xs font-medium uppercase tracking-wider text-zinc-500">{item.kicker}</div>
              <h3 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-100 lg:text-3xl">{item.title}</h3>
              {item.line && <p className="mt-2 text-sm text-zinc-400">{item.line}</p>}
            </div>
          </div>
          <div className="relative w-full pl-14 md:pl-4">
            <div className="mb-5 md:hidden">
              <div className="text-2xs font-medium uppercase tracking-wider text-zinc-500">{item.kicker}</div>
              <h3 className="mt-1 text-xl font-semibold tracking-tight text-zinc-100">{item.title}</h3>
              {item.line && <p className="mt-1 text-sm text-zinc-400">{item.line}</p>}
            </div>
            {item.content}
          </div>
        </div>
      ))}
      <div style={{ height }} className="absolute left-8 top-0 w-px overflow-hidden bg-white/[0.06]">
        <motion.div style={{ height: lineHeight, opacity: lineOpacity }} className="absolute inset-x-0 top-0 w-px bg-gradient-to-b from-transparent via-zinc-300 to-[#0a84ff]" />
      </div>
    </div>
  );
}
