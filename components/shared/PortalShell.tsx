"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Lock, ShieldAlert } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { UserProfile } from "@/types/domain";
import { Alert } from "@/components/ui/alert";
import { Eyebrow } from "./Editorial";
import { ContourWatermark } from "./HeritageMotifs";
import { MarkerBadge } from "./StatusBadge";

/**
 * The role portal frame: an evergreen identity banner over an ivory workspace.
 *
 * The banner states who is signed in, which role they hold and what the role is
 * allowed to do, so a field officer can tell at a glance that they are inside the
 * protected workspace rather than a public page.
 */
export function PortalShell({
  portalKey,
  user,
  children,
}: {
  portalKey: "mitra" | "farmer" | "admin";
  user: UserProfile;
  children?: ReactNode;
}) {
  const { t } = useTranslation();
  const portalCopy = t.portals[portalKey];
  const isPendingApproval = user.accountStatus === "pending_approval";

  return (
    <main className="flex-1">
      <section className="on-dark relative overflow-hidden bg-emerald-deep text-ivory-warm">
        <ContourWatermark className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] text-gold/15" />
        <div className="editorial-shell relative py-8 md:py-10">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[11px] text-ivory-warm/65 transition-colors hover:text-gold-bright"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.villages.backToHome}
          </Link>

          <div className="mt-6 flex flex-wrap items-start justify-between gap-5">
            <div className="max-w-[62ch]">
              <Eyebrow tone="ivory">{portalCopy.roleLabel}</Eyebrow>
              <h1 className="mt-3 font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2.5rem]">
                {portalCopy.title}
              </h1>
              <p className="mt-3 text-[13px] leading-6 text-ivory-warm/75">
                {portalCopy.summary}
              </p>
            </div>

            <div className="min-w-56 border-t border-ivory-warm/20 pt-3">
              <p className="font-label text-ivory-warm/50">{t.status.authenticatedAs}</p>
              <p className="mt-1 text-[14px] text-ivory-warm">{user.fullName}</p>
              <p className="mt-0.5 text-[11px] text-gold-bright">
                {t.auth.roles[user.primaryRole]}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <MarkerBadge tone="evergreen">
                  <Lock aria-hidden="true" className="h-3 w-3" />
                  {t.status.rbacEnforced}
                </MarkerBadge>
                <MarkerBadge
                  tone={isPendingApproval ? "terracotta" : "evergreen"}
                >
                  {t.status.accountStatus}: {t.status[user.accountStatus]}
                </MarkerBadge>
              </div>
            </div>
          </div>

          <p className="mt-5 border-l-2 border-gold pl-3 text-[11px] leading-5 text-ivory-warm/60">
            {portalCopy.status}
          </p>
        </div>
      </section>

      <div className="surface-ivory">
        <div className="editorial-shell py-6 md:py-8">
          {isPendingApproval ? (
            <Alert variant="warning" className="mb-5">
              <p className="flex items-center gap-2 font-semibold">
                <ShieldAlert aria-hidden="true" className="h-4 w-4" />
                {t.auth.pendingApprovalTitle}
              </p>
              <p className="mt-1">{t.auth.pendingApprovalBody}</p>
            </Alert>
          ) : null}

          {children}
        </div>
      </div>
    </main>
  );
}
