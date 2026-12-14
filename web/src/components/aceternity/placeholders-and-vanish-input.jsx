// Aceternity UI: Placeholders And Vanish Input. Restyled for the dark research shell; canvas widened so long questions vanish whole.
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "../../lib/utils.js";

const W = 1600, H = 120;

export function PlaceholdersAndVanishInput({ placeholders, onChange, onSubmit, disabled, className, leading }) {
  const [currentPlaceholder, setCurrentPlaceholder] = useState(0);
  const intervalRef = useRef(null);
  const startAnimation = () => {
    intervalRef.current = setInterval(() => setCurrentPlaceholder((prev) => (prev + 1) % placeholders.length), 3000);
  };
  const handleVisibilityChange = () => {
    if (document.visibilityState !== "visible" && intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    } else if (document.visibilityState === "visible") {
      startAnimation();
    }
  };
  useEffect(() => {
    startAnimation();
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [placeholders]);

  const canvasRef = useRef(null);
  const newDataRef = useRef([]);
  const inputRef = useRef(null);
  const [value, setValue] = useState("");
  const [animating, setAnimating] = useState(false);

  const draw = useCallback(() => {
    if (!inputRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;
    canvas.width = W;
    canvas.height = H;
    ctx.clearRect(0, 0, W, H);
    const computedStyles = getComputedStyle(inputRef.current);
    const fontSize = parseFloat(computedStyles.getPropertyValue("font-size"));
    ctx.font = `${fontSize * 2}px ${computedStyles.fontFamily}`;
    ctx.fillStyle = "#FFF";
    ctx.fillText(value, 16, 40);
    const pixelData = ctx.getImageData(0, 0, W, H).data;
    const newData = [];
    for (let t = 0; t < H; t++) {
      const i = 4 * t * W;
      for (let n = 0; n < W; n++) {
        const e = i + 4 * n;
        if (pixelData[e] !== 0 && pixelData[e + 1] !== 0 && pixelData[e + 2] !== 0) {
          newData.push({ x: n, y: t, color: [pixelData[e], pixelData[e + 1], pixelData[e + 2], pixelData[e + 3]] });
        }
      }
    }
    newDataRef.current = newData.map(({ x, y, color }) => ({ x, y, r: 1, color: `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${color[3]})` }));
  }, [value]);

  useEffect(() => { draw(); }, [value, draw]);

  const animate = (start) => {
    const animateFrame = (pos = 0) => {
      requestAnimationFrame(() => {
        const newArr = [];
        for (let i = 0; i < newDataRef.current.length; i++) {
          const current = newDataRef.current[i];
          if (current.x < pos) {
            newArr.push(current);
          } else {
            if (current.r <= 0) { current.r = 0; continue; }
            current.x += Math.random() > 0.5 ? 1 : -1;
            current.y += Math.random() > 0.5 ? 1 : -1;
            current.r -= 0.05 * Math.random();
            newArr.push(current);
          }
        }
        newDataRef.current = newArr;
        const ctx = canvasRef.current?.getContext("2d");
        if (ctx) {
          ctx.clearRect(pos, 0, W, H);
          newDataRef.current.forEach(({ x, y, r, color }) => {
            if (x > pos) {
              ctx.beginPath();
              ctx.rect(x, y, r, r);
              ctx.fillStyle = color;
              ctx.strokeStyle = color;
              ctx.stroke();
            }
          });
        }
        if (newDataRef.current.length > 0) animateFrame(pos - 16);
        else { setValue(""); setAnimating(false); }
      });
    };
    animateFrame(start);
  };

  const vanishAndSubmit = () => {
    setAnimating(true);
    draw();
    const v = inputRef.current?.value || "";
    if (v && inputRef.current) {
      const maxX = newDataRef.current.reduce((prev, current) => (current.x > prev ? current.x : prev), 0);
      animate(maxX);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !animating) {
      e.preventDefault();
      if (!value.trim() || disabled) return;
      vanishAndSubmit();
      onSubmit && onSubmit(value);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!value.trim() || disabled || animating) return;
    vanishAndSubmit();
    onSubmit && onSubmit(value);
  };

  return (
    <form
      className={cn(
        "relative h-12 w-full overflow-hidden rounded-xl border border-line bg-panel transition duration-200 focus-within:border-white/20",
        value && "bg-raised",
        className
      )}
      onSubmit={handleSubmit}
    >
      <canvas
        className={cn("pointer-events-none absolute top-[20%] origin-top-left scale-50 transform pr-20 text-sm", leading ? "left-10" : "left-2 sm:left-10", !animating ? "opacity-0" : "opacity-100")}
        ref={canvasRef}
      />
      {leading && <div className="pointer-events-none absolute left-3.5 top-1/2 z-40 -translate-y-1/2 text-zinc-500">{leading}</div>}
      <input
        onChange={(e) => {
          if (!animating) {
            setValue(e.target.value);
            onChange && onChange(e);
          }
        }}
        onKeyDown={handleKeyDown}
        ref={inputRef}
        value={value}
        type="text"
        aria-label="Ask a question about a filing"
        className={cn("relative z-50 h-full w-full rounded-xl border-none bg-transparent pr-14 text-sm text-zinc-50 focus:outline-none focus:ring-0", leading ? "pl-10" : "pl-4 sm:pl-10", animating && "text-transparent")}
      />
      <button
        disabled={!value || disabled}
        type="submit"
        aria-label="Ask"
        className="absolute right-2 top-1/2 z-50 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg bg-zinc-100 transition duration-200 disabled:bg-white/[0.06]"
      >
        <motion.svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={cn("h-4 w-4", value ? "text-zinc-900" : "text-zinc-500")}>
          <path stroke="none" d="M0 0h24v24H0z" fill="none" />
          <motion.path d="M5 12l14 0" initial={{ strokeDasharray: "50%", strokeDashoffset: "50%" }} animate={{ strokeDashoffset: value ? 0 : "50%" }} transition={{ duration: 0.3, ease: "linear" }} />
          <path d="M13 18l6 -6" />
          <path d="M13 6l6 6" />
        </motion.svg>
      </button>
      <div className="pointer-events-none absolute inset-0 flex items-center rounded-xl">
        <AnimatePresence mode="wait">
          {!value && (
            <motion.p
              initial={{ y: 5, opacity: 0 }}
              key={`current-placeholder-${currentPlaceholder}`}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -15, opacity: 0 }}
              transition={{ duration: 0.3, ease: "linear" }}
              className={cn("w-[calc(100%-3.5rem)] truncate text-left text-sm font-normal text-zinc-500", leading ? "pl-10" : "pl-4 sm:pl-10")}
            >
              {placeholders[currentPlaceholder]}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </form>
  );
}
