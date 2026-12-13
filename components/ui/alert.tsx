import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A message band. The left rule carries the severity so the alert still reads
 * without colour: gold for pending or caution, terracotta for an error, forest
 * for a confirmation.
 */
export function Alert({
  variant = "info",
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  variant?: "info" | "warning" | "error" | "success";
}) {
  const styles = {
    info: "border-outline/30 border-l-outline bg-surface text-foreground",
    warning: "border-gold/40 border-l-gold bg-gold-soft/50 text-foreground",
    error: "border-terracotta/40 border-l-terracotta bg-terracotta-tint text-terracotta-ink",
    success: "border-emerald-moss/30 border-l-emerald-moss bg-forest-tint text-emerald-canopy",
  }[variant];

  return (
    <div
      role="alert"
      className={cn(
        "rounded-[2px] border border-l-[3px] px-4 py-3 text-[13px] leading-6",
        styles,
        className
      )}
      {...props}
    />
  );
}
