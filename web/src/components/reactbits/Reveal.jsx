// React Bits style reveal: GSAP fade-up for the children matching `selector` once the block scrolls into view.
// Uses IntersectionObserver because each view scrolls inside its own container.
import { useEffect, useRef } from "react";
import gsap from "gsap";

export default function Reveal({ children, selector = "[data-r]", stagger = 0.1, y = 18, className, onShow }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const items = el.querySelectorAll(selector);
    gsap.set(items, { opacity: 0, y });
    let tl;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      tl = gsap.timeline();
      tl.to(items, { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", stagger });
      onShow?.(tl, el);
    }, { threshold: 0.25 });
    io.observe(el);
    return () => { io.disconnect(); tl?.kill(); };
  }, []);
  return <div ref={ref} className={className}>{children}</div>;
}
