import * as React from "react";
import { cn } from "@/lib/utils";

export function Alert({
  variant = "info",
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & {
  variant?: "info" | "warning" | "error" | "success";
}) {
  const styles = {
    info: "border-border bg-surface text-foreground",
    warning: "border-gold/50 bg-gold-soft/45 text-foreground",
    error: "border-terracotta/40 bg-terracotta-tint text-terracotta-deep",
    success: "border-forest/30 bg-forest-tint text-forest",
  }[variant];

  return (
    <div
      role="alert"
      className={cn("rounded-xl border px-4 py-3 text-sm leading-relaxed", styles, className)}
      {...props}
    />
  );
}
