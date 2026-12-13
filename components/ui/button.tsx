import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-[2px] text-sm font-semibold whitespace-nowrap transition-colors duration-200 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "bg-emerald-canopy text-ivory-cream hover:bg-emerald-moss",
        secondary: "bg-terracotta-deep text-ivory-cream hover:bg-terracotta",
        outline:
          "border border-outline/40 bg-surface-elevated text-foreground hover:border-emerald-canopy/60 hover:bg-surface",
        ghost: "text-foreground hover:bg-surface",
        subtle: "bg-forest-tint text-emerald-canopy hover:bg-forest-tint/80",
      },
      size: {
        default: "min-h-11 px-4 py-2",
        sm: "min-h-9 px-3 text-xs",
        lg: "min-h-12 px-6 text-[15px]",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({
  className,
  variant,
  size,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { buttonVariants };
