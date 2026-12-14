// React Bits: ScrollReveal style. A statement whose words light up one after another as it comes into view.
import { useEffect, useRef } from "react";
import gsap from "gsap";

export default function WordReveal({ text, className = "", dim = 0.14 }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const words = el.querySelectorAll("[data-w]");
    gsap.set(words, { opacity: dim, filter: "blur(4px)" });
    let tl;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      tl = gsap.to(words, { opacity: 1, filter: "blur(0px)", duration: 0.5, stagger: 0.07, ease: "power2.out" });
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); tl?.kill(); };
  }, [text]);
  return (
    <p ref={ref} className={className}>
      {text.split(" ").map((w, i) => {
        const hi = w.startsWith("*");
        return <span key={i} data-w className={hi ? "text-zinc-50" : undefined}>{hi ? w.slice(1) : w} </span>;
      })}
    </p>
  );
}
