"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";
import type { UserProfile } from "@/types/domain";
import { Badge } from "@/components/ui/badge";
import { Alert } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
            <h1 className="font-serif text-3xl font-bold text-foreground">
              {portalCopy.title}
            </h1>
            <Badge variant="forest">
              <Lock className="h-3 w-3" />
              {t.status.rbacEnforced}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {portalCopy.roleLabel} · {t.status.authenticatedAs}{" "}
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

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>{portalCopy.title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm leading-relaxed text-muted-foreground">
            {portalCopy.summary}
          </p>
          <p className="text-xs font-semibold text-terracotta-deep">
            {portalCopy.status}
          </p>
        </CardContent>
      </Card>

      {children}
    </main>
  );
}
