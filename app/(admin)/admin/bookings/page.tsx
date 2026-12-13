import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import { connection } from "next/server";
import { PortalShell } from "@/components/shared/PortalShell";
import { AdminNav } from "@/components/shared/PortalNav";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedDate } from "@/lib/i18n/format";
import { listAllBookings, listMitraOptions } from "@/features/admin/repository";
import { AssignMitraForm, IssueItineraryForm } from "@/features/admin/AdminForms";
import {
  EmptyState,
  RegistryList,
  RegistryRow,
  RegistrySection,
  StateChip,
} from "@/components/shared/Registry";

const OPEN_STATES = [
  "submitted",
  "capacity_validation",
  "awaiting_host_response",
  "awaiting_mitra_assignment",
  "confirmed",
  "payment_pending",
  "partially_paid",
  "in_progress",
];

function chipTone(status: string) {
  if (status === "cancelled" || status === "disputed") return "attention" as const;
  if (status === "completed" || status === "settled" || status === "settlement_pending")
    return "closed" as const;
  if (OPEN_STATES.includes(status)) return "active" as const;
  return "neutral" as const;
}

async function BookingOversight() {
  await connection();
  const ctx = await requirePortalRole(["field_admin", "super_admin"], "/admin/bookings");
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const [bookings, mitras] = await Promise.all([listAllBookings(), listMitraOptions()]);
  const open = bookings.filter((booking) => OPEN_STATES.includes(booking.status)).length;

  return (
    <PortalShell portalKey="admin" user={ctx.profile}>
      <AdminNav />

      <RegistrySection
        eyebrow={t.admin.nav.bookings}
        title={t.admin.bookings.title}
        lead={t.admin.bookings.subtitle}
        count={bookings.length}
        actions={
          <p className="font-label text-muted-foreground">
            {open} open · {bookings.length - open} closed
          </p>
        }
      >
        {bookings.length === 0 ? (
          <EmptyState title={t.admin.bookings.title} body={t.admin.bookings.empty} />
        ) : (
          <RegistryList>
            {bookings.map((booking) => (
              <RegistryRow
                key={booking.id}
                reference={booking.bookingReference}
                title={`${formatLocalizedDate(booking.arrivalDate, locale)} → ${formatLocalizedDate(
                  booking.departureDate,
                  locale
                )}`}
                subtitle={
                  booking.languageAssistanceRequired
                    ? `${t.mitra.assignments.language}: ${booking.preferredLanguage}`
                    : undefined
                }
                facts={[
                  {
                    label: t.admin.dashboard.visitors,
                    value: booking.visitorCount,
                  },
                  {
                    label: t.admin.bookings.title,
                    value: booking.status.replace(/_/g, " "),
                  },
                ]}
                status={<StateChip tone={chipTone(booking.status)}>{booking.status.replace(/_/g, " ")}</StateChip>}
                actions={
                  <div className="w-full space-y-2 md:w-64">
                    <AssignMitraForm
                      bookingId={booking.id}
                      farmerId={booking.farmerId}
                      mitras={mitras}
                    />
                    <IssueItineraryForm bookingId={booking.id} />
                  </div>
                }
              />
            ))}
          </RegistryList>
        )}
      </RegistrySection>
    </PortalShell>
  );
}

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton label="BOOKINGS" />}>
      <BookingOversight />
    </Suspense>
  );
}
