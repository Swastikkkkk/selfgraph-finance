// Detail behind a click: a quiet trigger and a Radix collapsible, so pages lead with the visual and keep the prose one tap away.
import { useState } from "react";
import { LuChevronDown, LuInfo } from "react-icons/lu";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./collapsible.jsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip.jsx";
import { cn } from "../../lib/utils.js";

export function More({ label, children, className, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className={className}>
      <CollapsibleTrigger className="inline-flex items-center gap-1 text-2xs text-zinc-500 hover:text-zinc-200">
        {label}<LuChevronDown className={cn("h-3 w-3 transition-transform", open && "rotate-180")} />
      </CollapsibleTrigger>
      <CollapsibleContent className="data-[state=open]:animate-in data-[state=open]:fade-in-0">{children}</CollapsibleContent>
    </Collapsible>
  );
}

export function Info({ children, className }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button type="button" aria-label="More about this" className={cn("inline-flex text-zinc-500 hover:text-zinc-200", className)}><LuInfo className="h-3.5 w-3.5" /></button>
      </TooltipTrigger>
      <TooltipContent className="max-w-[280px] text-xs leading-relaxed">{children}</TooltipContent>
    </Tooltip>
  );
}
