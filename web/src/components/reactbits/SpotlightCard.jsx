// React Bits: SpotlightCard. A soft light follows the pointer across the card.
import { useRef } from "react";
import { cn } from "../../lib/utils.js";

export default function SpotlightCard({ children, className, as: Tag = "div", color = "rgba(255,255,255,0.07)", ...rest }) {
  const ref = useRef(null);
  const move = (e) => {
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--x", `${e.clientX - r.left}px`);
    ref.current.style.setProperty("--y", `${e.clientY - r.top}px`);
  };
  return (
    <Tag ref={ref} onMouseMove={move} {...rest}
      className={cn("group/spot relative overflow-hidden rounded-2xl border border-line bg-panel", className)}>
      <span aria-hidden className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/spot:opacity-100"
        style={{ background: `radial-gradient(420px circle at var(--x) var(--y), ${color}, transparent 45%)` }} />
      <div className="relative h-full">{children}</div>
    </Tag>
  );
}
