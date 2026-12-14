// React Bits: Magnet. The child leans toward the pointer while it is close.
import { useRef } from "react";
import { motion, useMotionValue, useSpring } from "motion/react";

export default function Magnet({ children, strength = 0.25, className = "" }) {
  const ref = useRef(null);
  const x = useSpring(useMotionValue(0), { stiffness: 220, damping: 18 });
  const y = useSpring(useMotionValue(0), { stiffness: 220, damping: 18 });
  const move = (e) => {
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const leave = () => { x.set(0); y.set(0); };
  return <motion.div ref={ref} onMouseMove={move} onMouseLeave={leave} style={{ x, y }} className={"inline-block " + className}>{children}</motion.div>;
}
