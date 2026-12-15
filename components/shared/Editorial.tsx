import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ContourWatermark, RidgeDivider } from "./HeritageMotifs";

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
  tone?: "forest" | "ivory" | "terracotta" | "gold";
  className?: string;
}) {
  const tones = {
    forest: "text-forest-soft",
    ivory: "text-ivory-warm/70",
    terracotta: "text-terracotta-deep",
    gold: "text-gold-deep",
  } as const;

  return (
    <p className={cn("font-label flex items-center gap-2", tones[tone], className)}>
      <span aria-hidden="true" className="h-px w-7 bg-current opacity-70" />
      {children}
    </p>
  );
}

/**
 * The portal header — one component, one rhythm, every portal.
 *
 * Eyebrow in PT Mono, a Playfair title, one line of context, a hairline rule and
 * an optional row of mono figures. The canopy atmosphere behind it is three
 * decorative layers: aria-hidden, pointer-events-none, opacity and transform
 * only, and stopped entirely under prefers-reduced-motion.
 */
export function PortalHeader({
  eyebrow,
  title,
  subtitle,
  metrics,
  actions,
  note,
  footer,
  backLink,
  watermark = true,
  ridge = false,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  metrics?: ReactNode;
  actions?: ReactNode;
  note?: ReactNode;
  footer?: ReactNode;
  backLink?: ReactNode;
  watermark?: boolean;
  ridge?: boolean;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "on-dark relative overflow-hidden bg-emerald-deep text-ivory-warm",
        className
      )}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="canopy-aura absolute inset-0" />
        <div className="canopy-mist animate-mist absolute -inset-x-1/4 bottom-0 h-2/3" />
        <div className="canopy-shaft animate-shaft absolute -top-24 right-[14%] h-[150%] w-32 rotate-12 sm:w-44" />
        {watermark ? (
          <ContourWatermark className="absolute -right-20 -top-24 h-[380px] w-[380px] text-gold/15" />
        ) : null}
      </div>

      <div className="editorial-shell relative">
        {backLink ? <div className="pt-6">{backLink}</div> : null}

        <div className="flex flex-col gap-6 py-10 md:flex-row md:items-end md:justify-between md:py-14">
          <div className="max-w-[62ch]">
            {eyebrow ? <Eyebrow tone="ivory">{eyebrow}</Eyebrow> : null}
            <h1 className="mt-3 font-serif text-[2rem] leading-[1.06] font-semibold tracking-[-0.025em] sm:text-[2.6rem] lg:text-[3.1rem]">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-4 max-w-[54ch] text-[14px] leading-7 text-ivory-warm/78">
                {subtitle}
              </p>
            ) : null}
          </div>

          {actions ? (
            <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>
          ) : null}
        </div>

        {metrics ? (
          <div className="flex flex-wrap items-end gap-x-10 gap-y-5 border-t border-ivory-warm/18 pt-5">
            {metrics}
          </div>
        ) : null}

        {footer ? <div className="mt-6">{footer}</div> : null}

        {note ? (
          <p className="mt-6 border-l-2 border-gold pl-3 text-[11px] leading-5 text-ivory-warm/60">
            {note}
          </p>
        ) : null}

        <div className={ridge ? "pb-3" : "pb-8 md:pb-10"} />
      </div>

      {ridge ? (
        <div aria-hidden="true" className="relative h-10 w-full sm:h-14">
          <RidgeDivider tone="ivory" className="absolute inset-x-0 bottom-0 h-full w-full" />
        </div>
      ) : null}
    </section>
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
            "mt-3 font-serif text-[1.85rem] leading-[1.1] font-semibold tracking-[-0.025em] sm:text-[2.35rem] lg:text-[2.9rem]",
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

/**
 * A metric card — the figure tile every portal uses.
 *
 * Label in tracked mono, the figure in PT Mono, one line of context under it.
 * Used for the count rows on the landing page and the staff dashboards, so a
 * figure reads the same wherever it appears.
 */
export function MetricCard({
  label,
  value,
  note,
  tone = "dark",
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  note?: ReactNode;
  tone?: "dark" | "light";
  className?: string;
}) {
  const light = tone === "light";
  return (
    <div
      className={cn(
        "card-surface p-5",
        light && "border-ivory-warm/20 bg-emerald-canopy/60 shadow-none",
        className
      )}
    >
      <p className={cn("font-label", light ? "text-ivory-warm/60" : "text-muted-foreground")}>
        {label}
      </p>
      <p
        className={cn(
          "mt-3 font-mono text-[1.75rem] leading-8 tabular-nums",
          light ? "text-gold-bright" : "text-foreground"
        )}
      >
        {value}
      </p>
      {note ? (
        <p
          className={cn(
            "mt-1.5 text-[11px] leading-4",
            light ? "text-ivory-warm/55" : "text-muted-foreground"
          )}
        >
          {note}
        </p>
      ) : null}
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
          size === "lg" && "text-[2.15rem] leading-9",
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
    <dl
      className={cn(
        "divide-y",
        light ? "divide-ivory-warm/15" : "divide-outline/20",
        className
      )}
    >
      {rows.map((row, index) => (
        <div
          key={index}
          className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-4 py-2.5 md:px-5"
        >
          <dt className={cn("font-label", light ? "text-ivory-warm/60" : "text-muted-foreground")}>
            {row.label}
          </dt>
          <dd
            className={cn(
              "text-right font-mono text-[13px] leading-5 tabular-nums",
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
