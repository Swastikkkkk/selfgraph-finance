// Aceternity UI: Hover Border Gradient. Kept neutral: a white sweep around the border, no coloured glow.
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { cn } from "../../lib/utils.js";

const MAP = {
  TOP: "radial-gradient(20.7% 50% at 50% 0%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 100%)",
  LEFT: "radial-gradient(16.6% 43.1% at 0% 50%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 100%)",
  BOTTOM: "radial-gradient(20.7% 50% at 50% 100%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 100%)",
  RIGHT: "radial-gradient(16.2% 41.2% at 100% 50%, rgba(255,255,255,0.85) 0%, rgba(255,255,255,0) 100%)",
};
const DIRS = ["TOP", "LEFT", "BOTTOM", "RIGHT"];

export function HoverBorderGradient({ children, className, containerClassName, as: Tag = "a", duration = 1, ...props }) {
  const [hovered, setHovered] = useState(false);
  const [dir, setDir] = useState("TOP");
  useEffect(() => {
    if (hovered) return;
    const id = setInterval(() => setDir((d) => DIRS[(DIRS.indexOf(d) + 1) % DIRS.length]), duration * 1000);
    return () => clearInterval(id);
  }, [hovered, duration]);
  return (
    <Tag onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      className={cn("relative flex h-min w-fit items-center justify-center overflow-visible rounded-full border border-line bg-white/[0.03] p-px transition duration-500", containerClassName)} {...props}>
      <div className={cn("z-10 flex items-center gap-2 rounded-[inherit] bg-canvas px-4 py-2 text-sm text-zinc-100", className)}>{children}</div>
      <motion.div className="absolute inset-0 z-0 flex-none overflow-hidden rounded-[inherit]" style={{ filter: "blur(2px)" }}
        initial={{ background: MAP[dir] }} animate={{ background: hovered ? MAP[dir] : MAP[dir] }} transition={{ ease: "linear", duration }} />
      <div className="absolute inset-[2px] z-[1] flex-none rounded-[100px] bg-canvas" />
    </Tag>
  );
}
