import { useMemo, useState } from "react";
import { LuChevronRight, LuLibrary, LuSearch, LuWaypoints } from "react-icons/lu";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "../components/ui/collapsible.jsx";
import { ScrollArea } from "../components/ui/scroll-area.jsx";
import { Badge } from "../components/ui/badge.jsx";
import { TYPE_LABEL } from "../lib/data.js";
import { cn } from "../lib/utils.js";

export default function Library({ catalog, scope, onScope }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(() => new Set());
  const groups = useMemo(() => {
    if (!catalog) return [];
    const t = q.trim().toLowerCase();
    return catalog.companies
      .map((c) => ({
        name: c.name,
        filings: catalog.filings
          .filter((f) => f.company === c.name)
          .filter((f) => !t || f.name.toLowerCase().includes(t) || c.aliases.some((a) => a.toLowerCase().includes(t)))
          .sort((a, b) => b.fiscal_year - a.fiscal_year || a.doc.localeCompare(b.doc)),
      }))
      .filter((g) => g.filings.length);
  }, [catalog, q]);
  const scopeCompany = catalog?.filings.find((f) => f.doc === scope)?.company;
  const toggle = (name, v) => setOpen((s) => { const n = new Set(s); v ? n.add(name) : n.delete(name); return n; });

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 px-4 pb-2 pt-4 text-2xs font-medium uppercase tracking-wider text-zinc-500"><LuLibrary className="h-3.5 w-3.5" /> Library</div>
      <div className="px-3 pb-2">
        <div className="relative">
          <LuSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter companies or filings" className="h-8 w-full rounded-md border border-line bg-transparent pl-8 pr-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-white/20 focus:outline-none" />
        </div>
      </div>
      <button onClick={() => onScope(null)} className={cn("mx-3 mb-1 flex items-center gap-2 rounded-md px-2.5 py-2 text-left text-xs", !scope ? "bg-white/[0.06] text-zinc-50" : "text-zinc-400 hover:bg-white/[0.03] hover:text-zinc-200")}>
        <LuWaypoints className="h-3.5 w-3.5 text-[#0a84ff]" />
        <span className="flex-1">All filings</span>
        <span className="text-2xs text-zinc-500">graph routes</span>
      </button>
      <ScrollArea className="min-h-0 flex-1">
        <div className="px-3 pb-3">
          {groups.map((g) => {
            const isOpen = open.has(g.name) || !!q.trim() || scopeCompany === g.name;
            return (
              <Collapsible key={g.name} open={isOpen} onOpenChange={(v) => toggle(g.name, v)}>
                <CollapsibleTrigger className="group flex w-full items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-xs text-zinc-300 hover:bg-white/[0.03]">
                  <LuChevronRight className={cn("h-3 w-3 shrink-0 text-zinc-500 transition-transform", isOpen && "rotate-90")} />
                  <span className="flex-1 truncate">{g.name}</span>
                  <span className="text-2xs tabular-nums text-zinc-600">{g.filings.length}</span>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mb-1 ml-3.5 border-l border-line pl-2">
                    {g.filings.map((f) => (
                      <button key={f.doc} onClick={() => onScope(f.doc)} className={cn("flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs", scope === f.doc ? "bg-accent-soft text-zinc-50" : "text-zinc-400 hover:bg-white/[0.03] hover:text-zinc-200")}>
                        <span className="flex-1 truncate">{f.fiscal_year}{f.quarter ? " Q" + f.quarter : ""}</span>
                        <Badge variant={scope === f.doc ? "accent" : "outline"}>{TYPE_LABEL[f.doc_type] === "Earnings release" ? "Earnings" : TYPE_LABEL[f.doc_type] || f.doc_type}</Badge>
                      </button>
                    ))}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            );
          })}
        </div>
      </ScrollArea>
      <div className="border-t border-line px-4 py-3 text-2xs leading-relaxed text-zinc-500">
        {catalog ? `${catalog.filings.length} filings · ${catalog.companies.length} companies · ${catalog.filings.reduce((a, f) => a + f.n_pages, 0).toLocaleString("en-US")} pages` : "Loading the graph"}
        <br />Retrieval runs in this browser. No key needed.
      </div>
    </div>
  );
}
