"use client";

import { ShieldAlert, ShieldCheck, Clock } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";
import type { VerificationStatus } from "@/types/domain";

/**
 * The status chip — one shape, one size, one tracking value, every portal.
 *
 * Verified / pending / negative differ by colour only; the word itself is
 * whatever the server already decided. Colour is never the only signal: every
 * verification chip carries an icon as well.
 */
export const chipBase =
  "inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-[3px] text-[10.5px] leading-4 font-semibold uppercase tracking-[0.07em] whitespace-nowrap";

export const chipTones = {
  verified: "border-emerald-moss/45 bg-forest-tint text-emerald-canopy",
  pending: "border-gold/60 bg-gold-soft text-gold-deep",
  negative: "border-terracotta/45 bg-terracotta-tint text-terracotta-ink",
  neutral: "border-outline/35 bg-surface text-muted-foreground",
  onDark: "border-ivory-warm/30 bg-emerald-canopy text-ivory-warm/85",
} as const;

export type ChipTone = keyof typeof chipTones;

/** The chip on its own, for any state the server reports. */
export function StatusChip({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: ChipTone;
  className?: string;
}) {
  return (
    <span className={cn(chipBase, chipTones[tone], className)}>{children}</span>
  );
}

export function VerificationBadge({
  status,
  size = "md",
  className,
}: {
  status: VerificationStatus;
  size?: "sm" | "md";
  className?: string;
}) {
  const { t } = useTranslation();
  const label = t.villages.verificationBadge[status];

  const verified = status === "verified";
  const negative = status === "rejected" || status === "suspended";
  const Icon = verified ? ShieldCheck : negative ? ShieldAlert : Clock;

  return (
    <span
      className={cn(
        chipBase,
        verified && chipTones.verified,
        negative && chipTones.negative,
        !verified && !negative && chipTones.pending,
        size === "sm" && "gap-1 px-1.5 text-[9.5px]",
        className
      )}
    >
      <Icon aria-hidden="true" className={size === "sm" ? "h-2.5 w-2.5" : "h-3 w-3"} />
      {label}
    </span>
  );
}

/** A neutral marker for non-verification states such as "Pilot" or "Sandbox". */
export function MarkerBadge({
  children,
  tone = "ivory",
  className,
}: {
  children: React.ReactNode;
  tone?: "ivory" | "evergreen" | "terracotta";
  className?: string;
}) {
  return (
    <span
      className={cn(
        chipBase,
        tone === "ivory" && "border-outline/40 bg-surface-elevated text-muted-foreground",
        tone === "evergreen" && chipTones.onDark,
        tone === "terracotta" && chipTones.negative,
        className
      )}
    >
      {children}
    </span>
  );
}
