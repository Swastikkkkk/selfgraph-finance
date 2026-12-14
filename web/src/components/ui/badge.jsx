import { cva } from "class-variance-authority";
import { cn } from "../../lib/utils.js";

const badgeVariants = cva("inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-2xs font-medium [&_svg]:size-3", {
  variants: {
    variant: {
      default: "bg-white/[0.06] text-zinc-300",
      accent: "bg-accent-soft text-[#5aaeff]",
      outline: "border border-line text-zinc-400",
      solid: "bg-zinc-100 text-zinc-900",
    },
  },
  defaultVariants: { variant: "default" },
});

function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
