import { useEffect, useRef } from "react";
import gsap from "gsap";
import clsx from "clsx";

export const cx = clsx;

export function Card({ className, children, ...p }) {
  return <div className={cx("rounded-2xl border border-zinc-200 bg-white", className)} {...p}>{children}</div>;
}

export function Badge({ tone = "zinc", children, className }) {
  const tones = {
    zinc: "bg-zinc-100 text-zinc-700 border-zinc-200",
    blue: "bg-blue-50 text-blue-700 border-blue-200",
    green: "bg-emerald-50 text-emerald-700 border-emerald-200",
    dark: "bg-zinc-900 text-white border-zinc-900",
  };
  return <span className={cx("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium", tones[tone], className)}>{children}</span>;
}

export function Button({ variant = "primary", className, children, ...p }) {
  const v = {
    primary: "bg-zinc-900 text-white hover:bg-zinc-800 disabled:bg-zinc-300",
    blue: "bg-blue-600 text-white hover:bg-blue-700 disabled:bg-blue-300",
    ghost: "bg-white text-zinc-800 border border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50",
  };
  return <button className={cx("inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed", v[variant], className)} {...p}>{children}</button>;
}

// Words rise in one by one (React Bits' split-text idea, with GSAP).
export function SplitText({ text, className, delay = 0 }) {
  const ref = useRef(null);
  useEffect(() => {
    const els = ref.current.querySelectorAll("[data-w]");
    const t = gsap.fromTo(els, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "power3.out", stagger: 0.06, delay });
    return () => t.kill();
  }, [text, delay]);
  return (
    <span ref={ref} className={className}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="inline-block overflow-hidden align-bottom pb-[0.18em] -mb-[0.18em]">
          <span data-w className="inline-block">{w}&nbsp;</span>
        </span>
      ))}
    </span>
  );
}

export function CountUp({ to, decimals = 0, suffix = "", prefix = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const o = { v: 0 };
    const t = gsap.to(o, { v: to, duration: 1.4, ease: "power2.out", delay: 0.3,
      onUpdate: () => { if (ref.current) ref.current.textContent = prefix + o.v.toFixed(decimals) + suffix; } });
    return () => t.kill();
  }, [to, decimals, suffix, prefix]);
  return <span ref={ref}>{prefix}0{suffix}</span>;
}

export function Highlighted({ parts }) {
  return <>{parts.map((p, i) => (p.hit ? <mark key={i}>{p.w}</mark> : <span key={i}>{p.w}</span>))}</>;
}
