import Nav, { REPO } from "./components/Nav.jsx";
import Hero from "./components/Hero.jsx";
import Ask from "./components/Ask.jsx";
import Benchmark from "./components/Benchmark.jsx";
import How from "./components/How.jsx";
import Who from "./components/Who.jsx";

export default function App() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Ask />
        <Benchmark />
        <How />
        <Who />
      </main>
      <footer className="border-t border-zinc-200">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-sm text-zinc-500">
          <span>SelfGraph Finance. Built for HydraDB's Prove It hackathon. Apache-2.0.</span>
          <a href={REPO} target="_blank" rel="noreferrer" className="hover:text-zinc-900">GitHub</a>
        </div>
      </footer>
    </>
  );
}
