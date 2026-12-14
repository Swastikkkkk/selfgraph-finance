import * as React from "react";
import { Command as CommandPrimitive } from "cmdk";
import { LuSearch } from "react-icons/lu";
import { cn } from "../../lib/utils.js";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "./dialog.jsx";

const Command = React.forwardRef(({ className, ...props }, ref) => (
  <CommandPrimitive ref={ref} className={cn("flex h-full w-full flex-col overflow-hidden rounded-md bg-panel text-zinc-200", className)} {...props} />
));
Command.displayName = CommandPrimitive.displayName;

const CommandDialog = ({ children, title = "Search", description = "Search reports", ...props }) => (
  <Dialog {...props}>
    <DialogContent className="overflow-hidden p-0 sm:max-w-xl" hideClose>
      <DialogTitle className="sr-only">{title}</DialogTitle>
      <DialogDescription className="sr-only">{description}</DialogDescription>
      <Command className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-2xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-zinc-500 [&_[cmdk-group]]:px-2 [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-2">
        {children}
      </Command>
    </DialogContent>
  </Dialog>
);

const CommandInput = React.forwardRef(({ className, ...props }, ref) => (
  <div className="flex items-center gap-2 border-b border-line px-3" cmdk-input-wrapper="">
    <LuSearch className="h-4 w-4 shrink-0 text-zinc-500" />
    <CommandPrimitive.Input
      ref={ref}
      className={cn("flex h-11 w-full bg-transparent py-3 text-sm outline-none placeholder:text-zinc-500 disabled:opacity-50", className)}
      {...props}
    />
  </div>
));
CommandInput.displayName = CommandPrimitive.Input.displayName;

const CommandList = React.forwardRef(({ className, ...props }, ref) => (
  <CommandPrimitive.List ref={ref} className={cn("max-h-[380px] overflow-y-auto overflow-x-hidden pb-2", className)} {...props} />
));
CommandList.displayName = CommandPrimitive.List.displayName;

const CommandEmpty = React.forwardRef((props, ref) => <CommandPrimitive.Empty ref={ref} className="py-6 text-center text-sm text-zinc-500" {...props} />);
CommandEmpty.displayName = CommandPrimitive.Empty.displayName;

const CommandGroup = React.forwardRef(({ className, ...props }, ref) => (
  <CommandPrimitive.Group ref={ref} className={cn("overflow-hidden pt-2 text-zinc-200", className)} {...props} />
));
CommandGroup.displayName = CommandPrimitive.Group.displayName;

const CommandItem = React.forwardRef(({ className, ...props }, ref) => (
  <CommandPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex cursor-default select-none items-center gap-2 rounded-md text-sm outline-none data-[disabled=true]:pointer-events-none data-[selected=true]:bg-white/[0.06] data-[selected=true]:text-zinc-50 data-[disabled=true]:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
      className
    )}
    {...props}
  />
));
CommandItem.displayName = CommandPrimitive.Item.displayName;

const CommandShortcut = ({ className, ...props }) => <span className={cn("ml-auto text-2xs tracking-widest text-zinc-500", className)} {...props} />;

export { Command, CommandDialog, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem, CommandShortcut };
