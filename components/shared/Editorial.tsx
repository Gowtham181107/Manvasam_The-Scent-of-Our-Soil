import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Editorial primitives shared by every portal.
 *
 * These are the design system's composition rules in component form: a tracked
 * mono eyebrow, a serif display heading with a bounded measure, hairline rules
 * instead of card borders, and tabular mono figures for anything countable.
 */

export function Eyebrow({
  children,
  tone = "forest",
  className,
}: {
  children: ReactNode;
  tone?: "forest" | "ivory" | "terracotta";
  className?: string;
}) {
  const tones = {
    forest: "text-forest-soft",
    ivory: "text-ivory-warm/70",
    terracotta: "text-terracotta-deep",
  } as const;

  return (
    <p className={cn("font-label flex items-center gap-2", tones[tone], className)}>
      <span aria-hidden="true" className="h-px w-6 bg-current opacity-60" />
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  tone = "dark",
  align = "start",
  actions,
  id,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  tone?: "dark" | "light";
  align?: "start" | "center";
  actions?: ReactNode;
  id?: string;
}) {
  const light = tone === "light";
  return (
    <div
      className={cn(
        "flex flex-col gap-5 md:flex-row md:items-end md:justify-between",
        align === "center" && "md:flex-col md:items-center md:text-center"
      )}
    >
      <div className={cn("max-w-[62ch]", align === "center" && "mx-auto text-center")}>
        {eyebrow ? (
          <div className={cn(align === "center" && "flex justify-center")}>
            <Eyebrow tone={light ? "ivory" : "forest"}>{eyebrow}</Eyebrow>
          </div>
        ) : null}
        <h2
          id={id}
          className={cn(
            "mt-3 font-serif text-[1.75rem] leading-[1.14] font-semibold tracking-[-0.02em] sm:text-[2.25rem] lg:text-[2.75rem]",
            light ? "text-ivory-warm" : "text-foreground"
          )}
        >
          {title}
        </h2>
        {lead ? (
          <p
            className={cn(
              "mt-4 text-[15px] leading-7",
              light ? "text-ivory-warm/80" : "text-muted-foreground"
            )}
          >
            {lead}
          </p>
        ) : null}
      </div>
      {actions ? <div className="shrink-0">{actions}</div> : null}
    </div>
  );
}

/** A mono figure with its label — the design system's `mono-metric`. */
export function Metric({
  value,
  label,
  note,
  tone = "dark",
  size = "md",
}: {
  value: ReactNode;
  label: ReactNode;
  note?: ReactNode;
  tone?: "dark" | "light";
  size?: "sm" | "md" | "lg";
}) {
  const light = tone === "light";
  return (
    <div className="min-w-0">
      <p
        className={cn(
          "font-mono tabular-nums tracking-[-0.5px]",
          size === "lg" && "text-[2rem] leading-9",
          size === "md" && "text-[1.6rem] leading-8",
          size === "sm" && "text-[1.15rem] leading-6",
          light ? "text-gold-bright" : "text-foreground"
        )}
      >
        {value}
      </p>
      <p
        className={cn(
          "font-label mt-1.5",
          light ? "text-ivory-warm/65" : "text-muted-foreground"
        )}
      >
        {label}
      </p>
      {note ? (
        <p
          className={cn(
            "mt-1 text-[11px] leading-4",
            light ? "text-ivory-warm/50" : "text-muted-foreground/80"
          )}
        >
          {note}
        </p>
      ) : null}
    </div>
  );
}

/** A definition row separated by hairlines — the "editorial ledger". */
export function Ledger({
  rows,
  tone = "dark",
  className,
}: {
  rows: { label: ReactNode; value: ReactNode }[];
  tone?: "dark" | "light";
  className?: string;
}) {
  const light = tone === "light";
  return (
    <dl className={cn("divide-y", light ? "divide-ivory-warm/15" : "divide-outline/20", className)}>
      {rows.map((row, index) => (
        <div
          key={index}
          className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-2.5"
        >
          <dt className={cn("font-label", light ? "text-ivory-warm/60" : "text-muted-foreground")}>
            {row.label}
          </dt>
          <dd
            className={cn(
              "text-right text-[13px] leading-5",
              light ? "text-ivory-warm" : "text-foreground"
            )}
          >
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** A numbered index marker (01 / 03) used on editorial compositions. */
export function IndexMark({
  current,
  total,
  tone = "light",
}: {
  current: number;
  total: number;
  tone?: "dark" | "light";
}) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return (
    <p
      className={cn(
        "font-mono text-[11px] tracking-[0.18em]",
        tone === "light" ? "text-ivory-warm/60" : "text-muted-foreground"
      )}
    >
      {pad(current)}
      <span aria-hidden="true" className="mx-1 opacity-50">
        /
      </span>
      {pad(total)}
    </p>
  );
}
