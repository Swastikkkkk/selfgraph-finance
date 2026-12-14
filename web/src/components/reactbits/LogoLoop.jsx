// React Bits: LogoLoop. An endless, edge-faded strip of items; hovering pauses it.
import { cn } from "../../lib/utils.js";

export default function LogoLoop({ items, render, speed = 40, reverse = false, className }) {
  const list = [...items, ...items];
  return (
    <div className={cn("group/loop relative flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]", className)}>
      <div className="flex w-max shrink-0 gap-3 pr-3 group-hover/loop:[animation-play-state:paused]"
        style={{ animation: `sgf-loop ${speed}s linear infinite`, animationDirection: reverse ? "reverse" : "normal" }}>
        {list.map((x, i) => <div key={i} aria-hidden={i >= items.length || undefined}>{render(x)}</div>)}
      </div>
    </div>
  );
}
