import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-[2px] text-sm font-semibold whitespace-nowrap transition-[background-color,border-color,color,transform,box-shadow] duration-200 active:translate-y-px disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-emerald-canopy text-ivory-cream ring-1 ring-gold-bright/25 ring-inset hover:bg-emerald-moss hover:ring-gold-bright/40",
        secondary: "bg-terracotta-deep text-ivory-cream hover:bg-terracotta",
        outline:
          "border border-emerald-canopy/35 bg-surface-elevated text-emerald-canopy hover:border-emerald-canopy/70 hover:bg-surface",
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
