// React Bits: RotatingText. Cycles through words, each letter rolling up into place.
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";

export default function RotatingText({ words, interval = 2200, className = "" }) {
  const [i, setI] = useState(0);
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % words.length), interval); return () => clearInterval(t); }, [words.length, interval]);
  return (
    <span className={"relative inline-flex overflow-hidden align-bottom " + className}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={words[i]} className="inline-flex" aria-live="polite">
          {words[i].split("").map((c, k) => (
            <motion.span key={k} className="inline-block"
              initial={{ y: "100%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-110%", opacity: 0 }}
              transition={{ type: "spring", damping: 26, stiffness: 380, delay: k * 0.018 }}>
              {c === " " ? " " : c}
            </motion.span>
          ))}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
