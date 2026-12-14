// Aceternity UI: Bento Grid. Cards are links so every tile leads somewhere.
import { LuArrowUpRight } from "react-icons/lu";
import { cn } from "../../lib/utils.js";

export function BentoGrid({ className, children }) {
  return <div className={cn("mx-auto grid grid-cols-1 gap-3 md:auto-rows-[16.5rem] md:grid-cols-3", className)}>{children}</div>;
}

export function BentoGridItem({ className, title, description, header, icon: Icon, href, step, external, onClick }) {
  return (
    <a
      href={href}
      onClick={onClick}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
      className={cn(
        "group/bento relative row-span-1 flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-line bg-panel p-5 transition duration-200 hover:border-white/20 hover:bg-[#141416]",
        className
      )}
    >
      {header}
      <div className="transition duration-200 group-hover/bento:translate-x-1">
        <div className="flex items-center gap-2">
          {Icon && <Icon className="h-4 w-4 text-zinc-400 group-hover/bento:text-zinc-100" />}
          {step && <span className="rounded-full border border-line px-2 py-0.5 text-2xs tabular-nums text-zinc-400">{step}</span>}
          <LuArrowUpRight className="ml-auto h-4 w-4 text-zinc-600 transition group-hover/bento:text-zinc-100" />
        </div>
        <div className="mt-2 text-base font-semibold tracking-tight text-zinc-50">{title}</div>
        <div className="mt-1 text-xs leading-relaxed text-zinc-400">{description}</div>
      </div>
    </a>
  );
}
