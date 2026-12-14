// React Bits: BlurText. Words arrive one by one, from a soft blur to sharp, when the text scrolls into view.
import { useRef } from "react";
import { motion, useInView } from "motion/react";

export default function BlurText({ text, as: Tag = "span", delay = 0.06, start = 0, className = "", wordClassName = "" }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const words = text.split(" ");
  return (
    <Tag ref={ref} className={className}>
      {words.map((w, i) => (
        <motion.span key={i} className={"inline-block will-change-[filter,transform] " + wordClassName}
          initial={{ opacity: 0, filter: "blur(10px)", y: 14 }}
          animate={inView ? { opacity: 1, filter: "blur(0px)", y: 0 } : undefined}
          transition={{ duration: 0.6, delay: start + i * delay, ease: [0.22, 1, 0.36, 1] }}>
          {w}{i < words.length - 1 ? " " : ""}
        </motion.span>
      ))}
    </Tag>
  );
}
