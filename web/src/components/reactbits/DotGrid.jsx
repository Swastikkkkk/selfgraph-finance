// React Bits: DotGrid. A quiet field of dots that brighten and lean away from the pointer.
import { useEffect, useRef } from "react";

export default function DotGrid({ gap = 26, radius = 1.1, reach = 140, className = "" }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current, ctx = canvas.getContext("2d");
    const parent = canvas.parentElement;
    let w = 0, h = 0, dots = [], raf = 0, mx = -9999, my = -9999, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const size = () => {
      w = parent.clientWidth; h = parent.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr; canvas.style.width = w + "px"; canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      dots = [];
      for (let y = gap / 2; y < h; y += gap) for (let x = gap / 2; x < w; x += gap) dots.push({ x, y, ox: 0, oy: 0 });
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const d of dots) {
        const dx = d.x - mx, dy = d.y - my, dist = Math.hypot(dx, dy);
        const k = dist < reach ? 1 - dist / reach : 0;
        const tx = k ? (dx / (dist || 1)) * k * 10 : 0, ty = k ? (dy / (dist || 1)) * k * 10 : 0;
        d.ox += (tx - d.ox) * 0.15; d.oy += (ty - d.oy) * 0.15;
        // Fade toward the bottom so the grid sits behind the hero, not the page.
        const fade = Math.max(0, 1 - d.y / h) * 0.9 + 0.1;
        ctx.fillStyle = `rgba(255,255,255,${(0.09 + k * 0.5) * fade})`;
        ctx.beginPath(); ctx.arc(d.x + d.ox, d.y + d.oy, radius + k * 1.2, 0, Math.PI * 2); ctx.fill();
      }
      if (!still) raf = requestAnimationFrame(draw);
    };
    const move = (e) => { const r = canvas.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; };
    const leave = () => { mx = my = -9999; };
    size(); draw();
    const ro = new ResizeObserver(size); ro.observe(parent);
    parent.addEventListener("pointermove", move); parent.addEventListener("pointerleave", leave);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); parent.removeEventListener("pointermove", move); parent.removeEventListener("pointerleave", leave); };
  }, [gap, radius, reach]);
  return <canvas ref={ref} aria-hidden className={"pointer-events-none absolute inset-0 " + className} />;
}
