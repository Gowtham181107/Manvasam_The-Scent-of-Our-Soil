"use client";

import { Bus, Clock3 } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";
import type { MicroCircuit } from "@/types/domain";
import { VerificationBadge } from "./StatusBadge";

/**
 * The rural micro-circuit: morning, afternoon, evening, night.
 *
 * A timeline, not a map. Each stage shows what the village has actually
 * published; where a stage is not yet verified the panel says so rather than
 * inventing a plan.
 */
export function CircuitTimeline({
  circuit,
  tone = "light",
  className,
}: {
  circuit: MicroCircuit | null;
  tone?: "light" | "dark";
  className?: string;
}) {
  const { t } = useTranslation();
  const dark = tone === "dark";

  const stages = [
    { key: "01", label: t.explore.stageMorning, hint: t.explore.stageMorningHint, plan: circuit?.morningPlan },
    { key: "02", label: t.explore.stageAfternoon, hint: t.explore.stageAfternoonHint, plan: circuit?.afternoonPlan },
    { key: "03", label: t.explore.stageEvening, hint: t.explore.stageEveningHint, plan: circuit?.eveningPlan },
    { key: "04", label: t.explore.stageNight, hint: t.explore.stageNightHint, plan: circuit?.nightPlan },
  ];

  return (
    <div className={className}>
      {circuit ? (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <p className={cn("font-serif text-[1.15rem] font-semibold", dark ? "text-ivory-warm" : "text-foreground")}>
            {circuit.title}
          </p>
          <VerificationBadge status={circuit.verificationStatus} size="sm" />
          {circuit.isPriceVerified && circuit.additionalPriceInr !== null ? (
            <span className={cn("font-label", dark ? "text-gold-bright" : "text-terracotta-deep")}>
              ₹{circuit.additionalPriceInr}
            </span>
          ) : (
            <span className={cn("font-label", dark ? "text-ivory-warm/50" : "text-muted-foreground")}>
              {t.explore.pricePending}
            </span>
          )}
        </div>
      ) : null}

      <ol className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stages.map((stage, index) => (
          <li key={stage.key} className="relative">
            <div
              className={cn(
                "relative border-t pt-4",
                dark ? "border-ivory-warm/25" : "border-outline/30"
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "absolute -top-[4px] left-0 h-[7px] w-[7px] rounded-full",
                  circuit?.verificationStatus === "verified"
                    ? "bg-emerald-moss"
                    : "bg-gold"
                )}
              />
              <div className="flex items-baseline justify-between gap-2">
                <p className={cn("font-mono text-[10px] tracking-[0.16em]", dark ? "text-gold/80" : "text-terracotta-deep")}>
                  {stage.key}
                </p>
                {index < stages.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "hidden text-[10px] lg:inline",
                      dark ? "text-ivory-warm/25" : "text-outline/40"
                    )}
                  >
                    ───
                  </span>
                ) : null}
              </div>
              <h3 className={cn("mt-1.5 font-serif text-[1.1rem] leading-tight font-semibold", dark ? "text-ivory-warm" : "text-foreground")}>
                {stage.label}
              </h3>
              <p className={cn("mt-0.5 text-[11px] tracking-[0.08em] uppercase", dark ? "text-ivory-warm/55" : "text-muted-foreground")}>
                {stage.hint}
              </p>
              <p className={cn("mt-2.5 text-[12px] leading-5", dark ? "text-ivory-warm/75" : "text-muted-foreground")}>
                {stage.plan ?? t.explore.pendingVerificationNote}
              </p>
            </div>
          </li>
        ))}
      </ol>

      {circuit?.transportNotes ? (
        <p
          className={cn(
            "mt-5 flex items-start gap-2 border-t pt-4 text-[12px] leading-5",
            dark ? "border-ivory-warm/15 text-ivory-warm/70" : "border-outline/25 text-muted-foreground"
          )}
        >
          <Bus aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {circuit.transportNotes}
        </p>
      ) : (
        <p
          className={cn(
            "mt-5 flex items-start gap-2 border-t pt-4 text-[12px] leading-5",
            dark ? "border-ivory-warm/15 text-ivory-warm/60" : "border-outline/25 text-muted-foreground"
          )}
        >
          <Clock3 aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {t.explore.pendingVerificationNote}
        </p>
      )}
    </div>
  );
}
