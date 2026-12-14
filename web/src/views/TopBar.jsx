import { useEffect, useState } from "react";
import { LuCommand, LuFileText, LuGithub, LuMenu, LuSearch, LuSparkles, LuArrowRight, LuPlay } from "react-icons/lu";
import { JOURNEY, VIEWS } from "../lib/journey.js";
import { useLaunchVideo } from "../lib/media.js";
import { VideoModal } from "../components/aceternity/hero-video-dialog.jsx";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandShortcut } from "../components/ui/command.jsx";
import { REPO, START } from "../lib/present.js";
import { cn } from "../lib/utils.js";

export { VIEWS };

function Logo() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <circle cx="5" cy="12" r="2.4" className="fill-zinc-100" />
      <circle cx="18" cy="5.5" r="2.4" className="fill-zinc-100" />
      <circle cx="18" cy="18.5" r="2.4" className="fill-[#0a84ff]" />
      <path d="M7 11 16 6.5M7 13l9 4.5" className="stroke-zinc-500" strokeWidth="1.4" fill="none" />
    </svg>
  );
}

export default function TopBar({ view, catalog, onScope, onAsk, onMenu }) {
  const [open, setOpen] = useState(false);
  const [play, setPlay] = useState(false);
  const video = useLaunchVideo();
  useEffect(() => {
    const down = (e) => { if (e.key === "k" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); setOpen((o) => !o); } };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);
  const run = (fn) => { setOpen(false); fn(); };
  return (
    <header className="relative z-20 flex h-12 shrink-0 items-center gap-3 border-b border-line bg-canvas px-3 sm:px-4">
      <button onClick={onMenu} className="rounded-md p-1.5 text-zinc-400 hover:bg-white/[0.05] lg:hidden" aria-label="Open menu"><LuMenu className="h-4 w-4" /></button>
      <a href="#/home" className="flex items-center gap-2 pr-2">
        <Logo />
        <span className="text-sm font-semibold tracking-tight text-zinc-50">SelfGraph Finance</span>
      </a>
      <nav className="hidden items-center gap-0.5 md:flex" aria-label="Main">
        {JOURNEY.map((j) => (
          <a key={j.key} href={"#/" + j.key} className={cn("flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors", view === j.key ? "bg-white/[0.07] text-zinc-50" : "text-zinc-400 hover:text-zinc-100")}>
            <span className={cn("text-[10px] tabular-nums", view === j.key ? "text-[#0a84ff]" : "text-zinc-600")}>{j.step}</span>{j.nav}
          </a>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-1.5">
        <button onClick={() => setOpen(true)} className="flex h-8 items-center gap-2 rounded-md border border-line px-2.5 text-xs text-zinc-400 hover:border-white/15 hover:text-zinc-200">
          <LuSearch className="h-3.5 w-3.5" /><span className="hidden sm:inline">Search reports</span>
          <kbd className="hidden items-center gap-0.5 rounded border border-line px-1 font-sans text-2xs text-zinc-500 sm:inline-flex"><LuCommand className="h-2.5 w-2.5" />K</kbd>
        </button>
        {video && (
          <button onClick={() => setPlay(true)} className="hidden h-8 items-center gap-1.5 rounded-md px-2.5 text-xs text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100 lg:flex">
            <LuPlay className="h-3.5 w-3.5" /> Watch
          </button>
        )}
        {view === "home" && (
          <a href="#/research" className="hidden h-8 items-center gap-1.5 rounded-md bg-zinc-100 px-3 text-xs font-medium text-zinc-900 hover:bg-white sm:flex">Try it <LuArrowRight className="h-3.5 w-3.5" /></a>
        )}
        <a href={REPO} target="_blank" rel="noreferrer" aria-label="Source on GitHub" className="rounded-md p-2 text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-100"><LuGithub className="h-4 w-4" /></a>
      </div>
      <CommandDialog open={open} onOpenChange={setOpen} title="Search reports" description="Jump to a report or run an example question">
        <CommandInput placeholder="Company, ticker or year" />
        <CommandList>
          <CommandEmpty>No report matches.</CommandEmpty>
          <CommandGroup heading="Ask">
            {START.map((q) => (
              <CommandItem key={q} value={"ask " + q} onSelect={() => run(() => onAsk(q))}><LuSparkles className="text-zinc-500" /><span className="truncate">{q}</span></CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Reports">
            {catalog?.filings.map((f) => {
              const c = catalog.companies.find((x) => x.name === f.company);
              return (
                <CommandItem key={f.doc} value={`${f.name} ${c?.aliases.join(" ") || ""}`} onSelect={() => run(() => onScope(f.doc))}>
                  <LuFileText className="text-zinc-500" /><span className="truncate">{f.name}</span><CommandShortcut>{f.n_pages} pp</CommandShortcut>
                </CommandItem>
              );
            })}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
      {video && <VideoModal open={play} onClose={() => setPlay(false)} video={video} portrait={video.onlyPortrait} />}
    </header>
  );
}
