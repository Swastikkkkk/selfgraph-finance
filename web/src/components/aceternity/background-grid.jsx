// Aceternity UI: Grid and Dot Backgrounds. Neutral lines only, faded out with a radial mask.
import { cn } from "../../lib/utils.js";

export function GridBackground({ className, dots = false }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      <div
        className="absolute inset-0"
        style={dots ? {
          backgroundImage: "radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        } : {
          backgroundImage: "linear-gradient(to right, rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.045) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
      <div className="absolute inset-0 bg-canvas [mask-image:radial-gradient(ellipse_at_center,transparent_15%,black_75%)]" />
    </div>
  );
}
