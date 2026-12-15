import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import type { Metadata } from "next";
import { Alert } from "@/components/ui/alert";
import { requireAuthenticatedContext } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedDate } from "@/lib/i18n/format";
import { countUnreadNotifications, listNotifications } from "@/features/notifications/repository";
import { MarkAllReadForm } from "@/features/notifications/NotificationForms";
import { Metric, PortalHeader } from "@/components/shared/Editorial";
import { MarkerBadge } from "@/components/shared/StatusBadge";

export const metadata: Metadata = { title: "Notifications" };

async function NotificationsPage() {
  await requireAuthenticatedContext("/notifications");
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const [notifications, unread] = await Promise.all([
    listNotifications(50),
    countUnreadNotifications(),
  ]);

  return (
    <main className="flex-1">
      <PortalHeader
        eyebrow={t.notifications.title}
        title={t.notifications.title}
        subtitle={t.notifications.subtitle}
        actions={<MarkAllReadForm />}
        metrics={
          <Metric
            tone="light"
            value={String(unread).padStart(2, "0")}
            label={t.notifications.unread}
            size="sm"
          />
        }
      />

      <section className="surface-ivory">
        <div className="editorial-shell max-w-3xl py-10">
          {notifications.length === 0 ? (
            <Alert variant="info">{t.notifications.empty}</Alert>
          ) : (
            <ul className="divide-y divide-outline/20 border-y border-outline/20">
              {notifications.map((note) => (
                <li key={note.id} className="register-row">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-serif text-[1.05rem] font-semibold text-foreground">
                      {note.title}
                    </p>
                    <MarkerBadge tone={note.isRead ? "ivory" : "evergreen"}>
                      {note.eventType.replace(/\./g, " ")}
                    </MarkerBadge>
                  </div>
                  <p className="mt-1.5 text-[13px] leading-6 text-muted-foreground">
                    {note.body}
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-muted-foreground/80">
                    {formatLocalizedDate(note.createdAt, locale)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <PageSkeleton label="NOTIFICATIONS" />
      }
    >
      <NotificationsPage />
    </Suspense>
  );
}
