import { LuGithub } from "react-icons/lu";
export const REPO = "https://github.com/Swastikkkkk/selfgraph-finance";
export default function Nav() {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-neutral-50/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
        <a href="#top" className="flex items-center gap-2.5">
          <img src="/favicon.svg" alt="" className="h-7 w-7" />
          <span className="font-display text-[15px] font-semibold tracking-tight">SelfGraph Finance</span>
        </a>
        <nav className="flex items-center gap-1 text-sm text-zinc-600">
          <a href="#ask" className="rounded-lg px-3 py-1.5 hover:bg-zinc-100 hover:text-zinc-900">Ask</a>
          <a href="#benchmark" className="rounded-lg px-3 py-1.5 hover:bg-zinc-100 hover:text-zinc-900">Benchmark</a>
          <a href="#how" className="hidden rounded-lg px-3 py-1.5 hover:bg-zinc-100 hover:text-zinc-900 sm:block">How it works</a>
          <a href={REPO} target="_blank" rel="noreferrer" className="ml-1 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-zinc-800 hover:border-zinc-300">
            <LuGithub className="h-4 w-4" /> Code
          </a>
        </nav>
      </div>
    </header>
  );
}
