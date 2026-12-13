"use client";

import { Button } from "@/components/ui/button";
import { useTranslation } from "@/hooks/useTranslation";
import { markAllReadAction } from "./actions";

export function MarkAllReadForm() {
  const { t } = useTranslation();

  return (
    <form action={markAllReadAction}>
      <Button type="submit" size="sm" variant="outline">
        {t.notifications.markAll}
      </Button>
    </form>
  );
}
