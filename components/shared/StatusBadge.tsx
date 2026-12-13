"use client";

import { ShieldAlert, ShieldCheck, Clock } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import { cn } from "@/lib/utils";
import type { VerificationStatus } from "@/types/domain";

/**
 * Verification state.
 *
 * Colour is never the only signal: every badge carries an icon and the status
 * word itself, and an unverified state is never styled to look approved.
 */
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
        "inline-flex items-center gap-1.5 rounded-[2px] border font-label whitespace-nowrap",
        size === "sm" ? "px-1.5 py-0.5 text-[9px]" : "px-2 py-1 text-[10px]",
        verified && "border-emerald-moss bg-emerald-moss text-ivory-warm",
        negative && "border-terracotta bg-terracotta-tint text-terracotta-ink",
        !verified && !negative && "border-gold/60 bg-gold-soft text-gold-deep",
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
        "inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-1 font-label text-[10px]",
        tone === "ivory" && "border-outline/40 bg-surface-elevated text-muted-foreground",
        tone === "evergreen" && "border-ivory-warm/30 bg-emerald-canopy text-ivory-warm/85",
        tone === "terracotta" && "border-terracotta/40 bg-terracotta-tint text-terracotta-ink",
        className
      )}
    >
      {children}
    </span>
  );
}
