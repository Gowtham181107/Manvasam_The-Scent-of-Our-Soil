import * as React from "react";
import { cn } from "@/lib/utils";

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "flex h-11 w-full rounded border border-border bg-surface-elevated px-3 py-2 text-[15px] text-foreground placeholder:text-muted-foreground/70 focus-visible:border-forest-soft focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-forest/30 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  );
}

export function Label({
  className,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(
        "font-label block text-muted-foreground",
        className
      )}
      {...props}
    />
  );
}
