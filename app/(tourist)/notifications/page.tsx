import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { requireAuthenticatedContext } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedDate } from "@/lib/i18n/format";
import { countUnreadNotifications, listNotifications } from "@/features/notifications/repository";
import { MarkAllReadForm } from "@/features/notifications/NotificationForms";

async function NotificationsPage() {
  await requireAuthenticatedContext("/notifications");
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const [notifications, unread] = await Promise.all([
    listNotifications(50),
    countUnreadNotifications(),
  ]);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-foreground">
            {t.notifications.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{t.notifications.subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          {unread > 0 ? (
            <Badge variant="gold">
              {unread} {t.notifications.unread}
            </Badge>
          ) : null}
          <MarkAllReadForm />
        </div>
      </div>

      {notifications.length === 0 ? (
        <Alert variant="info">{t.notifications.empty}</Alert>
      ) : (
        <div className="space-y-3">
          {notifications.map((note) => (
            <Card key={note.id}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">{note.title}</CardTitle>
                  <Badge variant={note.isRead ? "neutral" : "forest"}>
                    {note.eventType.replace(/\./g, " ")}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">
                <p>{note.body}</p>
                <p className="mt-1 text-xs">{formatLocalizedDate(note.createdAt, locale)}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </main>
  );
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-16 text-sm text-muted-foreground">
          Loading notifications…
        </div>
      }
    >
      <NotificationsPage />
    </Suspense>
  );
}
