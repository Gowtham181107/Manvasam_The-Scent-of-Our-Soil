import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Small square marker. Pills are reserved by the design system for region tags
 * and step indicators, so badges stay at the 2px radius.
 */
const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-0.5 font-label text-[10px] transition-colors",
  {
    variants: {
      variant: {
        forest: "border-emerald-moss/40 bg-forest-tint text-emerald-canopy",
        terracotta: "border-terracotta/40 bg-terracotta-tint text-terracotta-ink",
        gold: "border-gold/50 bg-gold-soft text-gold-deep",
        neutral: "border-outline/30 bg-surface text-muted-foreground",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant, className }))} {...props} />
  );
}
