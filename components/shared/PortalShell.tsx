"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { UserProfile } from "@/types/domain";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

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
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/"
            className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.villages.backToHome}
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.5px] text-foreground">
              {portalCopy.title}
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-forest-tint px-2.5 py-0.5 font-label text-forest">
              <Lock className="h-3 w-3" />
              {t.status.rbacEnforced}
            </span>
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            <span className="font-label text-terracotta-deep">{portalCopy.roleLabel}</span>
            <span className="mx-2 text-border">/</span>
            {t.status.authenticatedAs}{" "}
            <span className="font-semibold text-foreground">{user.fullName}</span> (
            {t.auth.roles[user.primaryRole]})
          </p>
        </div>

        <Badge variant={isPendingApproval ? "gold" : "forest"}>
          {t.status.accountStatus}: {t.status[user.accountStatus]}
        </Badge>
      </div>

      {isPendingApproval ? (
        <Alert variant="warning" className="mb-6">
          <p className="font-semibold">{t.auth.pendingApprovalTitle}</p>
          <p className="mt-1">{t.auth.pendingApprovalBody}</p>
        </Alert>
      ) : null}

      <div className="mb-8 border-l-2 border-gold pl-5">
        <p className="max-w-[65ch] text-sm leading-6 text-muted-foreground">
          {portalCopy.summary}
        </p>
        <p className="mt-2 font-label text-terracotta-deep">{portalCopy.status}</p>
      </div>

      {children}
    </main>
  );
}
