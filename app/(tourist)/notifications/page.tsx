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
import { Eyebrow, Metric } from "@/components/shared/Editorial";
import { MarkerBadge } from "@/components/shared/StatusBadge";
import { ContourWatermark } from "@/components/shared/HeritageMotifs";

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
      <section className="on-dark relative overflow-hidden bg-emerald-deep text-ivory-warm">
        <ContourWatermark className="pointer-events-none absolute -right-16 -top-20 h-[320px] w-[320px] text-gold/15" />
        <div className="editorial-shell relative flex flex-wrap items-end justify-between gap-6 py-10 md:py-14">
          <div>
            <Eyebrow tone="ivory">{t.notifications.title}</Eyebrow>
            <h1 className="mt-3 font-serif text-[2rem] leading-tight font-semibold sm:text-[2.6rem]">
              {t.notifications.title}
            </h1>
            <p className="mt-3 max-w-[52ch] text-[13px] leading-6 text-ivory-warm/75">
              {t.notifications.subtitle}
            </p>
          </div>
          <div className="flex items-center gap-5">
            <Metric
              tone="light"
              value={String(unread).padStart(2, "0")}
              label={t.notifications.unread}
              size="sm"
            />
            <MarkAllReadForm />
          </div>
        </div>
      </section>

      <section className="surface-ivory">
        <div className="editorial-shell max-w-3xl py-10">
          {notifications.length === 0 ? (
            <Alert variant="info">{t.notifications.empty}</Alert>
          ) : (
            <ul className="divide-y divide-outline/20 border-y border-outline/20">
              {notifications.map((note) => (
                <li key={note.id} className="py-4">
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
