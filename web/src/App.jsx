import { useEffect, useState } from "react";
import TopBar, { VIEWS } from "./views/TopBar.jsx";
import Library from "./views/Library.jsx";
import Research from "./views/Research.jsx";
import BenchmarkView from "./views/BenchmarkView.jsx";
import MethodView from "./views/MethodView.jsx";
import ChangesView from "./views/ChangesView.jsx";
import Home from "./views/Home.jsx";
import JourneyBar from "./views/JourneyBar.jsx";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "./components/ui/dialog.jsx";
import { TooltipProvider } from "./components/ui/tooltip.jsx";
import { loadCatalog, loadBenchmark } from "./lib/data.js";

const readView = () => {
  const v = (location.hash || "").replace(/^#\/?/, "");
  return VIEWS.some(([k]) => k === v) ? v : "home";
};

export default function App() {
  const [view, setView] = useState(readView);
  const [catalog, setCatalog] = useState(null);
  const [bench, setBench] = useState([]);
  const [scope, setScope] = useState(null);
  const [pending, setPending] = useState(null);
  const [menu, setMenu] = useState(false);

  useEffect(() => { loadCatalog().then(setCatalog); loadBenchmark().then(setBench); }, []);
  useEffect(() => {
    const on = () => setView(readView());
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);

  const toResearch = () => { if (view !== "research") location.hash = "#/research"; };
  const pickScope = (doc) => { setScope(doc); setMenu(false); toResearch(); };
  const askNow = (q) => { setPending(q); toResearch(); };

  return (
    <TooltipProvider delayDuration={200}>
      <div className="flex h-full flex-col">
        <TopBar view={view} catalog={catalog} onScope={pickScope} onAsk={askNow} onMenu={() => setMenu(true)} />
        {view !== "home" && <JourneyBar view={view} />}
        <div className="min-h-0 flex-1">
          {view === "research" && (
            <div className="grid h-full min-h-0 lg:grid-cols-[248px_minmax(0,1fr)]">
              <aside className="hidden min-h-0 border-r border-line lg:block"><Library catalog={catalog} scope={scope} onScope={pickScope} /></aside>
              <Research catalog={catalog} bench={bench} scope={scope} onScope={setScope} pending={pending} onPendingDone={() => setPending(null)} />
            </div>
          )}
          {view === "home" && <Home onAsk={askNow} />}
          {view === "changes" && <ChangesView catalog={catalog} />}
          {view === "method" && <MethodView />}
          {view === "benchmark" && <BenchmarkView bench={bench} />}
        </div>
      </div>
      <Dialog open={menu} onOpenChange={setMenu}>
        <DialogContent className="left-0 top-0 h-full max-w-[300px] translate-x-0 translate-y-0 rounded-none p-0 data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:rounded-none">
          <DialogTitle className="sr-only">Library</DialogTitle>
          <DialogDescription className="sr-only">Pick a filing</DialogDescription>
          <div className="flex h-full flex-col">
            <nav className="flex flex-col gap-0.5 border-b border-line p-3 md:hidden" aria-label="Main">
              {VIEWS.map(([k, l], i) => <a key={k} href={"#/" + k} onClick={() => setMenu(false)} className={"flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-white/[0.05] " + (k === view ? "bg-white/[0.06] text-zinc-50" : "text-zinc-300")}>{i > 0 && <span className="w-3 text-2xs tabular-nums text-zinc-500">{i}</span>}{l}</a>)}
            </nav>
            <div className="min-h-0 flex-1"><Library catalog={catalog} scope={scope} onScope={pickScope} /></div>
          </div>
        </DialogContent>
      </Dialog>
    </TooltipProvider>
  );
}
