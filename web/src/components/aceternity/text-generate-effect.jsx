// Aceternity UI: Text Generate Effect. Takes highlighted parts so matched terms keep their mark while the words fade in.
import { useEffect } from "react";
import { motion, stagger, useAnimate } from "motion/react";
import { cn } from "../../lib/utils.js";

export function TextGenerateEffect({ words, parts, className, filter = true, duration = 0.4, step = 0.015 }) {
  const [scope, animate] = useAnimate();
  const list = parts || words.split(" ").map((w) => ({ w: w + " ", hit: false }));
  useEffect(() => {
    animate("span", { opacity: 1, filter: filter ? "blur(0px)" : "none" }, { duration, delay: stagger(step) });
  }, [scope.current, words, parts]);
  return (
    <motion.span ref={scope} className={cn("leading-relaxed", className)}>
      {list.map((p, idx) =>
        p.hit ? (
          <motion.span key={idx} className="opacity-0" style={{ filter: filter ? "blur(8px)" : "none" }}><mark>{p.w}</mark></motion.span>
        ) : (
          <motion.span key={idx} className="opacity-0" style={{ filter: filter ? "blur(8px)" : "none" }}>{p.w}</motion.span>
        )
      )}
    </motion.span>
  );
}
