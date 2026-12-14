import { cn } from "../../lib/utils.js";

export function Separator({ className, orientation = "horizontal" }) {
  return <div role="none" className={cn("shrink-0 bg-line", orientation === "horizontal" ? "h-px w-full" : "h-full w-px", className)} />;
}
