import { Card } from "./ui.jsx";
export default function Who() {
  const rows = [
    ["Who", "Equity analysts, credit analysts, auditors and finance teams who read filings every day."],
    ["The pain", "A number pulled by keyword search or a chatbot has to be checked by hand. One wrong-year figure in a model costs more than the tool."],
    ["Why this", "Every answer comes with the path and the page, so checking takes seconds. Retrieval is free to run."],
  ];
  return (
    <section className="mx-auto max-w-6xl px-5 py-12">
      <h2 className="font-display text-3xl font-semibold tracking-tight">Who it's for</h2>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {rows.map(([t, d]) => (<Card key={t} className="p-5"><div className="font-medium">{t}</div><p className="mt-1.5 text-sm leading-relaxed text-zinc-600">{d}</p></Card>))}
      </div>
    </section>
  );
}
