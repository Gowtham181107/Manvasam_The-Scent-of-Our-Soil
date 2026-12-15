import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Eyebrow } from "./Editorial";
import { StatusChip, type ChipTone } from "./StatusBadge";

/**
 * The operational register kit.
 *
 * Staff portals are working surfaces, not dashboards: a queue is a list of rows
 * separated by hairlines, each row carrying a reference, a subject, the facts that
 * matter and the one action that is legal at that point. Rows are a definition
 * list, so every value keeps its label on every screen width — no table that
 * collapses into unlabelled numbers on a phone.
 *
 * The row rhythm itself lives in `.register-row` (app/globals.css): one padding
 * scale, one hover wash and one gold edge, shared by every list in every portal.
 */

export function RegistrySection({
  eyebrow,
  title,
  lead,
  count,
  actions,
  children,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  count?: number;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-label={typeof title === "string" ? title : undefined}>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-outline/25 pb-4">
        <div className="max-w-[62ch]">
          {eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : null}
          <h2 className="mt-2 font-serif text-[1.65rem] leading-tight font-semibold tracking-[-0.025em] text-foreground sm:text-[2rem]">
            {title}
          </h2>
          {lead ? (
            <p className="mt-2 text-[13px] leading-6 text-muted-foreground">{lead}</p>
          ) : null}
        </div>
        <div className="flex items-center gap-4">
          {typeof count === "number" ? (
            <p className="font-mono text-[1.6rem] leading-none tabular-nums text-terracotta-deep">
              {String(count).padStart(2, "0")}
            </p>
          ) : null}
          {actions}
        </div>
      </div>
      {children}
    </section>
  );
}

export function RegistryList({ children }: { children: ReactNode }) {
  return <ol className="divide-y divide-outline/20">{children}</ol>;
}

export interface RegistryFact {
  label: ReactNode;
  value: ReactNode;
  wide?: boolean;
  /** Render the value in PT Mono, right-aligned — for figures and references. */
  figure?: boolean;
}

export function RegistryRow({
  reference,
  title,
  subtitle,
  facts,
  status,
  actions,
  className,
}: {
  reference?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  facts?: RegistryFact[];
  status?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <li className={cn("register-row grid gap-3 md:grid-cols-12 md:gap-6", className)}>
      <div className="md:col-span-5">
        {reference ? (
          <p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
            {reference}
          </p>
        ) : null}
        <h3 className="mt-1 font-serif text-[1.08rem] leading-snug font-semibold text-foreground">
          {title}
        </h3>
        {subtitle ? (
          <p className="mt-1 max-w-[46ch] text-[12px] leading-5 text-muted-foreground">
            {subtitle}
          </p>
        ) : null}
      </div>

      {facts && facts.length > 0 ? (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 md:col-span-4">
          {facts.map((fact, index) => (
            <div key={index} className={cn(fact.wide && "col-span-2")}>
              <dt className="font-label text-muted-foreground">{fact.label}</dt>
              <dd
                className={cn(
                  "mt-0.5 text-[12px] leading-5 text-foreground",
                  fact.figure && "font-mono tabular-nums"
                )}
              >
                {fact.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <div className="md:col-span-4" />
      )}

      <div className="flex flex-wrap items-start gap-3 md:col-span-3 md:flex-col md:items-end">
        {status}
        {actions}
      </div>
    </li>
  );
}

/** An honest empty state: says what is missing and who fills it. */
export function EmptyState({
  title,
  body,
  action,
}: {
  title: ReactNode;
  body: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="card-surface mt-6 p-5">
      <p className="font-serif text-[1.18rem] font-semibold text-foreground">{title}</p>
      <p className="mt-1.5 max-w-[56ch] text-[13px] leading-6 text-muted-foreground">{body}</p>
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}

const stateTones: Record<
  "neutral" | "active" | "waiting" | "closed" | "attention",
  ChipTone
> = {
  neutral: "neutral",
  active: "verified",
  waiting: "pending",
  closed: "neutral",
  attention: "negative",
};

/** A small status chip for operational states (not verification states). */
export function StateChip({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "active" | "waiting" | "closed" | "attention";
}) {
  return (
    <StatusChip tone={stateTones[tone]}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {children}
    </StatusChip>
  );
}
