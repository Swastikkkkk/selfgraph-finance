// Aceternity-style MacBook: the lid opens when it scrolls into view, then the screen plays the launch video.
// The screen plays muted on a loop with no controls (so nothing to download). "Play with sound" opens the full player.
import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { LuPlay, LuVolume2 } from "react-icons/lu";
import { VideoModal } from "./hero-video-dialog.jsx";
import { cn } from "../../lib/utils.js";

const ROWS = [14, 14, 13, 12, 11];

function Keyboard() {
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-[4%]">
      {ROWS.map((n, r) => (
        <div key={r} className="flex min-h-0 flex-1 gap-[0.6%]" style={{ paddingLeft: `${r * 2}%`, paddingRight: `${r * 2}%` }}>
          {Array.from({ length: n }).map((_, k) => (
            <span key={k} className={cn("h-full flex-1 rounded-[2px] bg-[#0b0b0c] shadow-[0_-1px_0_rgba(255,255,255,0.06)_inset]",
              r === 4 && k === Math.floor(n / 2) && "flex-[5]")} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function Macbook({ video, className, title = "Launch video" }) {
  const wrap = useRef(null);
  const screen = useRef(null);
  const reduce = useReducedMotion();
  const inView = useInView(wrap, { amount: 0.35, once: true });
  const [open, setOpen] = useState(false);
  const [play, setPlay] = useState(false);

  // Start the silent loop once the lid is open; pause it while the sound version is playing.
  useEffect(() => {
    const v = screen.current;
    if (!v) return;
    if (open && !play) v.play().catch(() => {});
    else v.pause();
  }, [open, play]);

  return (
    <div ref={wrap} className={cn("relative mx-auto w-full max-w-4xl select-none", className)} style={{ perspective: "calc(min(896px, 100vw) * 2)" }}>
      {/* Lid */}
      <motion.div
        initial={reduce ? false : { rotateX: -110 }}
        animate={inView || reduce ? { rotateX: 0 } : { rotateX: -110 }}
        transition={{ type: "spring", stiffness: 45, damping: 16, mass: 1.1, delay: 0.1 }}
        onAnimationComplete={() => inView && setOpen(true)}
        style={{ transformOrigin: "50% 100%", transformStyle: "preserve-3d" }}
        className="relative mx-auto w-[84%]"
      >
        {/* Screen side */}
        <div className="relative rounded-[clamp(10px,2vw,22px)] bg-[#1c1c1e] p-[clamp(5px,1.1vw,12px)] pb-[clamp(10px,2vw,22px)] shadow-[0_0_0_1px_rgba(255,255,255,0.08)_inset]"
          style={{ backfaceVisibility: "hidden" }}>
          <div className="absolute left-1/2 top-[clamp(2px,0.4vw,5px)] h-[clamp(2px,0.35vw,4px)] w-[clamp(2px,0.35vw,4px)] -translate-x-1/2 rounded-full bg-zinc-700" />
          <div className="group relative aspect-video overflow-hidden rounded-[clamp(3px,0.6vw,6px)] bg-black">
            <video ref={screen} src={video.src} poster={video.poster || undefined} muted loop playsInline preload="metadata"
              disablePictureInPicture controlsList="nodownload" onContextMenu={(e) => e.preventDefault()}
              aria-label={title} className="h-full w-full object-cover" />
            <button type="button" onClick={() => setPlay(true)} aria-label="Play the launch video with sound"
              className="absolute inset-0 flex items-end justify-start p-[clamp(8px,2vw,20px)] focus-visible:outline-none">
              <span className="flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3 py-1.5 text-[clamp(11px,1.3vw,13px)] font-medium text-zinc-100 backdrop-blur-md transition group-hover:bg-black/75">
                <LuVolume2 className="h-3.5 w-3.5" /> Play with sound
              </span>
            </button>
            {!open && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black">
                <LuPlay className="h-8 w-8 text-zinc-700" />
              </div>
            )}
          </div>
        </div>
        {/* Back of the lid, seen while it is closed */}
        <div className="absolute inset-0 flex items-center justify-center rounded-[clamp(10px,2vw,22px)] bg-gradient-to-b from-[#2a2a2d] to-[#1a1a1c] shadow-[0_0_0_1px_rgba(255,255,255,0.08)_inset]"
          style={{ transform: "rotateX(180deg)", backfaceVisibility: "hidden" }}>
          <svg viewBox="0 0 24 24" className="h-[12%] w-[12%] text-zinc-500" fill="currentColor" aria-hidden>
            <circle cx="5" cy="12" r="2.4" /><circle cx="18" cy="6" r="2.4" /><circle cx="18" cy="18" r="2.4" />
            <path d="M6.8 11 16.3 6.9l.6 1.3-9.5 4.1zM6.8 13l.6-1.3 9.5 4.1-.6 1.3z" />
          </svg>
        </div>
      </motion.div>

      {/* Base: the keyboard deck seen from above, then its front edge */}
      <div className="relative w-full" style={{ height: 0, paddingBottom: "18.5%", transformStyle: "preserve-3d" }}>
        <div className="absolute left-[8%] top-0 flex aspect-[16/7] w-[84%] flex-col rounded-b-[clamp(8px,1.6vw,18px)] bg-[#232325] px-[6%] pb-[3%] pt-[2.5%] shadow-[0_0_0_1px_rgba(255,255,255,0.06)_inset]"
          style={{ transform: "rotateX(68deg)", transformOrigin: "50% 0%" }}>
          <Keyboard />
          <div className="mx-auto mt-[3%] h-[32%] w-[36%] shrink-0 rounded-[clamp(4px,0.8vw,10px)] bg-[#1d1d1f] shadow-[0_0_0_1px_rgba(255,255,255,0.07)_inset]" />
        </div>
      </div>
      <div className="relative mx-auto h-[clamp(7px,1.4vw,14px)] w-full rounded-b-[clamp(10px,2vw,20px)] rounded-t-[2px] bg-gradient-to-b from-[#3a3a3d] to-[#1c1c1e]">
        <div className="mx-auto h-[45%] w-[14%] rounded-b-lg bg-[#141416]" />
      </div>

      <VideoModal open={play} onClose={() => setPlay(false)} video={video} portrait={video.onlyPortrait} />
    </div>
  );
}
