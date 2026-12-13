"use client";

import { ShieldAlert, ShieldCheck, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useTranslation } from "@/hooks/useTranslation";
import type { VerificationStatus } from "@/types/domain";

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const { t } = useTranslation();
  const label = t.villages.verificationBadge[status];

  if (status === "verified") {
    return (
      <Badge variant="forest">
        <ShieldCheck className="h-3.5 w-3.5" />
        {label}
      </Badge>
    );
  }

  if (status === "rejected" || status === "suspended") {
    return (
      <Badge variant="terracotta">
        <ShieldAlert className="h-3.5 w-3.5" />
        {label}
      </Badge>
    );
  }

  return (
    <Badge variant="gold">
      <Clock className="h-3.5 w-3.5" />
      {label}
    </Badge>
  );
}
