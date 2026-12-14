// Add a company the site doesn't ship: an uploaded annual report PDF, built into a SelfGraph graph
// by the /api/live function and shown like the others. (Ticker lookup from SEC EDGAR is off for now.)
import { useState } from "react";
import { LuPlus, LuLoaderCircle, LuFileUp } from "react-icons/lu";
import { Button } from "../components/ui/button.jsx";
import { Input } from "../components/ui/input.jsx";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "../components/ui/dialog.jsx";
import { buildLive } from "../lib/data.js";

export default function AddCompany({ onAdded }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [file, setFile] = useState(null);
  const [company, setCompany] = useState("");
  const [fy, setFy] = useState("");

  async function run(form) {
    setBusy(true); setErr("");
    try { onAdded(await buildLive(form)); setOpen(false); }
    catch (e) { setErr(String(e.message || e)); }
    finally { setBusy(false); }
  }
  const byPdf = (e) => { e.preventDefault(); const f = new FormData(); f.set("mode", "pdf"); f.set("file", file); f.set("company", company); f.set("fiscal_year", fy); run(f); };

  return (
    <>
      <Button variant="outline" size="sm" className="mt-2 w-full justify-start text-xs" onClick={() => setOpen(true)}><LuPlus /> Add a company</Button>
      <Dialog open={open} onOpenChange={(o) => !busy && setOpen(o)}>
        <DialogContent className="max-w-md">
          <DialogTitle className="text-base">Add a company</DialogTitle>
          <DialogDescription className="text-xs text-zinc-400">
            Upload an annual report. SelfGraph builds its graph in seconds.
          </DialogDescription>
              <form onSubmit={byPdf} className="mt-4 space-y-3">
                <label className="block text-2xs text-zinc-500">Annual report PDF, up to 4 MB
                  <input type="file" accept="application/pdf" required onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="mt-1 block w-full text-xs text-zinc-400 file:mr-3 file:rounded-md file:border-0 file:bg-white/[0.08] file:px-3 file:py-1.5 file:text-xs file:text-zinc-200" />
                </label>
                <div className="grid grid-cols-[1fr_110px] gap-2">
                  <label className="text-2xs text-zinc-500">Company<Input className="mt-1 text-xs" value={company} onChange={(e) => setCompany(e.target.value)} required /></label>
                  <label className="text-2xs text-zinc-500">Fiscal year<Input className="mt-1 text-xs" inputMode="numeric" value={fy} onChange={(e) => setFy(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="2024" required /></label>
                </div>
                <Button type="submit" size="sm" disabled={busy || !file || !company || fy.length !== 4}>{busy ? <LuLoaderCircle className="animate-spin" /> : <LuFileUp />} Build the graph</Button>
              </form>
          {busy && <p className="text-xs text-zinc-400">Building the graph.</p>}
          {err && <p className="rounded-md border border-line p-3 text-xs text-zinc-400">That didn't work: {err}</p>}
        </DialogContent>
      </Dialog>
    </>
  );
}
