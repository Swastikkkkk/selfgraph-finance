// React Bits: AnimatedContent (GSAP). Runs when mounted or when `replay` changes, since the panels scroll inside their own containers.
import { useEffect, useRef } from "react";
import gsap from "gsap";

export default function AnimatedContent({ children, distance = 16, direction = "vertical", reverse = false, duration = 0.5, ease = "power3.out", initialOpacity = 0, scale = 1, delay = 0, stagger = 0, selector, replay, className }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const axis = direction === "horizontal" ? "x" : "y";
    const offset = reverse ? -distance : distance;
    const targets = selector ? el.querySelectorAll(selector) : el;
    const t = gsap.fromTo(targets, { [axis]: offset, scale, opacity: initialOpacity }, { [axis]: 0, scale: 1, opacity: 1, duration, ease, delay, stagger });
    return () => t.kill();
  }, [replay]);
  return <div ref={ref} className={className}>{children}</div>;
}
