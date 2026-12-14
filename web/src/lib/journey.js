// The guided path through the site. Every page knows where it sits, what it is for and where to go next,
// so a visitor never has to work out the order on their own.
import { LuMessageSquareText, LuHistory, LuChartColumn, LuWaypoints, LuHouse } from "react-icons/lu";
import { REPO } from "./present.js";

export const JOURNEY = [
  {
    key: "research", step: 1, nav: "Ask", title: "Ask a question", icon: LuMessageSquareText,
    purpose: "Ask about any of the 84 reports. You get the number, the path the graph took and the page it came from.",
    how: ["Type a question or pick an example", "Follow the path: company, year, table, page", "Click a page to read the real filing"],
    deeper: { label: "How the path is found", href: "#/method" },
  },
  {
    key: "changes", step: 2, nav: "What changed", title: "See what changed", icon: LuHistory,
    purpose: "Every key number for 32 companies, year by year. Numbers a later report corrected are shown with both versions.",
    how: ["Pick a company on the left", "Look for corrected numbers at the top", "Click any number to open its page"],
    deeper: { label: "How corrections are tracked", href: "#/method" },
  },
  {
    key: "benchmark", step: 3, nav: "Results", title: "Check the results", icon: LuChartColumn,
    purpose: "How often each system finds the right page and the right answer on 150 real analyst questions.",
    how: ["Read the headline: answers right", "Compare against vector and keyword search", "Open any question to see what each system found"],
    deeper: { label: "Rerun it with make eval", href: REPO + "/tree/main/benchmark", external: true },
  },
  {
    key: "method", step: 4, nav: "How it works", title: "How it works", icon: LuWaypoints,
    purpose: "The graph behind the answers, what is checked, and the limits. Open For developers for the details.",
    how: ["See the graph: company, filing, table, page", "Read what is checked and what is not", "Open For developers for code and commands"],
    deeper: { label: "Read the source on GitHub", href: REPO, external: true },
  },
];

export const HOME = { key: "home", nav: "Home", title: "Home", icon: LuHouse };
export const VIEWS = [["home", "Home"], ...JOURNEY.map((j) => [j.key, j.nav])];
export const stepOf = (key) => JOURNEY.find((j) => j.key === key);
export const nextOf = (key) => JOURNEY[JOURNEY.findIndex((j) => j.key === key) + 1] || null;
export const prevOf = (key) => { const i = JOURNEY.findIndex((j) => j.key === key); return i > 0 ? JOURNEY[i - 1] : HOME; };
