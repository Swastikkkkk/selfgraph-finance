// A progress ring that draws itself and counts up when it scrolls into view (React Bits CountUp inside).
import { useRef } from "react";
import { motion, useInView } from "motion/react";
import CountUp from "./CountUp.jsx";

export default function Ring({ value, size = 132, stroke = 8, main = false, delay = 0 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return (
    <div ref={ref} className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={main ? "#0a84ff" : "#a1a1aa"} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={inView ? { strokeDashoffset: c * (1 - value / 100) } : undefined}
          transition={{ duration: 1.6, delay, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <CountUp to={value} suffix="%" duration={1.6} delay={delay} className="text-3xl font-semibold tabular-nums tracking-tight text-zinc-50" />
      </div>
    </div>
  );
}
