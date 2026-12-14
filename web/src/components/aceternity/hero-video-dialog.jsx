// Aceternity / Magic UI style Hero Video Dialog: a thumbnail with a play button that opens the video in a modal.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { LuPlay, LuX } from "react-icons/lu";
import { cn } from "../../lib/utils.js";

export function VideoPlayer({ video, autoPlay, className }) {
  if (video.youtube) {
    return (
      <iframe
        className={cn("h-full w-full", className)}
        src={`https://www.youtube-nocookie.com/embed/${video.youtube}?rel=0${autoPlay ? "&autoplay=1" : ""}`}
        title={video.title}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
      />
    );
  }
  return (
    <video className={cn("h-full w-full bg-black object-contain", className)} src={video.src} poster={video.poster || undefined}
      controls controlsList="nodownload noplaybackrate" disablePictureInPicture onContextMenu={(e) => e.preventDefault()} playsInline autoPlay={autoPlay} preload="metadata" />
  );
}

export function HeroVideoDialog({ video, thumbnail, className, label = "Play video", portrait }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={cn("relative", className)}>
      <button type="button" aria-label={label} onClick={() => setOpen(true)} className="group relative block w-full cursor-pointer overflow-hidden rounded-2xl border border-line text-left">
        <div className="transition duration-300 group-hover:scale-[1.01] group-hover:brightness-75">{thumbnail}</div>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-black/40 backdrop-blur-md transition duration-200 group-hover:scale-110">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-50 text-zinc-900 shadow-lg"><LuPlay className="ml-0.5 h-5 w-5" /></span>
          </span>
        </div>
      </button>
      <VideoModal open={open} onClose={() => setOpen(false)} video={video} portrait={portrait} />
    </div>
  );
}

export function VideoModal({ open, onClose, video, portrait }) {
  // Close on Escape and stop the page behind from scrolling while the video is open.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  if (typeof document === "undefined") return null;
  // Rendered into <body> so animated (transformed) sections can't trap the fixed overlay.
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={video.title}>
          <motion.div initial={{ y: 24, scale: 0.97, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 24, scale: 0.97, opacity: 0 }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }} onClick={(e) => e.stopPropagation()}
            style={portrait ? { height: "min(86dvh, calc((100vw - 2rem) * 16 / 9))" } : undefined}
            className={cn("relative overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl", portrait ? "aspect-[9/16]" : "aspect-video w-full max-w-5xl")}>
            <VideoPlayer video={video} autoPlay />
          </motion.div>
          <button onClick={onClose} aria-label="Close video" className="absolute right-4 top-4 rounded-full border border-white/15 bg-black/50 p-2 text-zinc-300 hover:text-white"><LuX className="h-4 w-4" /></button>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
