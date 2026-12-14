import { PageSkeleton } from "@/components/shared/PageSkeleton";

import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { ArrowLeft, CalendarDays, MapPin, Users } from "lucide-react";
import { PortalShell } from "@/components/shared/PortalShell";
import { MitraNav } from "@/components/shared/PortalNav";
import { Alert } from "@/components/ui/alert";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedCurrencyINR, formatLocalizedDate } from "@/lib/i18n/format";
import { availableAssignmentActions } from "@/lib/bookings/assignment-machine";
import { buildItinerary } from "@/lib/bookings/itinerary";
import { getMitraAssignment, getMitraWorkspace } from "@/features/mitra/repository";
import { getVillageBookingOptions } from "@/features/tourist/repository";
import { getIssuedItinerary } from "@/features/bookings/repository";
import { CoordinationForm, AssignmentStatusForm } from "@/features/mitra/MitraForms";
import { Ledger } from "@/components/shared/Editorial";
import { StateChip } from "@/components/shared/Registry";

async function AssignmentDetail({ reference }: { reference: string }) {
  await connection();
  const ctx = await requirePortalRole(
    ["mitra", "field_admin", "super_admin"],
    `/mitra/assignments/${reference}`
  );
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const workspace = await getMitraWorkspace(ctx.userId);
  const assignment = workspace.mitraProfileId
    ? await getMitraAssignment(workspace.mitraProfileId, reference)
    : null;

  if (!assignment) {
    return (
      <PortalShell portalKey="mitra" user={ctx.profile}>
        <MitraNav />
        <Alert variant="warning">{t.mitra.assignments.notFound}</Alert>
        <Link
          href="/mitra/assignments"
          className="mt-4 inline-block text-[13px] text-terracotta-deep hover:underline"
        >
          {t.mitra.assignments.backToList}
        </Link>
      </PortalShell>
    );
  }

  const options = workspace.villageId
    ? await getVillageBookingOptions(workspace.villageId)
    : { experiences: [], stays: [], food: [], circuit: null, attractions: [], custodians: [] };

  const issued = await getIssuedItinerary(assignment.bookingId);

  const itinerary = buildItinerary({
    circuit: options.circuit
      ? {
          morningPlan: options.circuit.morningPlan,
          afternoonPlan: options.circuit.afternoonPlan,
          eveningPlan: options.circuit.eveningPlan,
          nightPlan: options.circuit.nightPlan,
          verificationStatus: options.circuit.verificationStatus,
        }
      : null,
    experiences: options.experiences,
    attractions: options.attractions,
    hasStay: false,
  });

  const slotLabel: Record<string, string> = {
    morning: t.explore.stageMorning,
    afternoon: t.explore.stageAfternoon,
    evening: t.explore.stageEvening,
    night: t.explore.stageNight,
  };

  const stops = issued.length > 0
    ? issued.map((item) => ({
        slot: item.slot,
        title: item.title,
        detail: item.detail,
        isVerified: item.isVerified,
      }))
    : itinerary;

  return (
    <PortalShell portalKey="mitra" user={ctx.profile}>
      <MitraNav />

      <Link
        href="/mitra/assignments"
        className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground transition-colors hover:text-terracotta-deep"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t.mitra.assignments.backToList}
      </Link>

      {/* Visit header: the facts a Mitra needs before leaving home. */}
      <header className="mt-4 border-b border-outline/30 pb-5">
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
            {t.mitra.nav.assignments}
          </p>
          <StateChip
            tone={
              assignment.status === "completed"
                ? "closed"
                : assignment.status === "in_progress"
                  ? "active"
                  : "waiting"
            }
          >
            {assignment.status.replace(/_/g, " ")}
          </StateChip>
        </div>
        <h1 className="mt-2 font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.02em] text-foreground sm:text-[2.4rem]">
          {assignment.bookingReference}
        </h1>

        <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3">
          <div className="flex items-center gap-2">
            <CalendarDays aria-hidden="true" className="h-3.5 w-3.5 text-terracotta" />
            <div>
              <dt className="font-label text-muted-foreground">
                {t.mitra.assignments.statusLabel}
              </dt>
              <dd className="text-[13px] text-foreground">
                {assignment.arrivalDate
                  ? formatLocalizedDate(assignment.arrivalDate, locale)
                  : "—"}
                {" → "}
                {assignment.departureDate
                  ? formatLocalizedDate(assignment.departureDate, locale)
                  : "—"}
              </dd>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Users aria-hidden="true" className="h-3.5 w-3.5 text-terracotta" />
            <div>
              <dt className="font-label text-muted-foreground">
                {t.mitra.assignments.visitors}
              </dt>
              <dd className="text-[13px] text-foreground">{assignment.visitorCount ?? 0}</dd>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-terracotta" />
            <div>
              <dt className="font-label text-muted-foreground">
                {t.mitra.assignments.meetingPoint}
              </dt>
              <dd className="text-[13px] text-foreground">
                {assignment.meetingPoint ?? "—"}
              </dd>
            </div>
          </div>
        </dl>
      </header>

      <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Itinerary — what the Mitra interprets for the visitors. */}
        <section className="lg:col-span-7">
          <div className="flex items-baseline justify-between gap-4 border-b border-outline/30 pb-3">
            <h2 className="font-serif text-[1.3rem] font-semibold text-foreground">
              {t.mitra.assignments.itinerary}
            </h2>
            <span className="font-label text-muted-foreground">
              {issued.length > 0 ? t.admin.itinerary.issuedNote : t.explore.circuitEyebrow}
            </span>
          </div>

          <ol className="mt-4 space-y-4">
            {stops.map((stop, index) => (
              <li key={`${stop.slot}-${index}`} className="relative border-t border-outline/20 pt-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-label text-terracotta-deep">
                    {slotLabel[stop.slot] ?? stop.slot}
                  </p>
                  <StateChip tone={stop.isVerified ? "active" : "waiting"}>
                    {stop.isVerified
                      ? t.villages.verificationBadge.verified
                      : t.villages.verificationBadge.pending_verification}
                  </StateChip>
                </div>
                <p className="mt-1.5 font-serif text-[1.05rem] font-semibold text-foreground">
                  {stop.title}
                </p>
                {stop.detail ? (
                  <p className="mt-1 max-w-[56ch] text-[12px] leading-5 text-muted-foreground">
                    {stop.detail}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        </section>

        {/* Coordination panel. */}
        <aside className="space-y-8 lg:col-span-5 lg:border-l lg:border-outline/25 lg:pl-10">
          <div>
            <div className="border-b border-outline/30 pb-3">
              <h2 className="font-serif text-[1.3rem] font-semibold text-foreground">
                {t.mitra.assignments.statusLabel}
              </h2>
            </div>
            <div className="mt-4">
              <AssignmentStatusForm
                assignmentId={assignment.id}
                bookingReference={assignment.bookingReference}
                actions={availableAssignmentActions(assignment.status)}
              />
            </div>
          </div>

          <div>
            <div className="border-b border-outline/30 pb-3">
              <h2 className="font-serif text-[1.3rem] font-semibold text-foreground">
                {t.mitra.assignments.meetingPoint}
              </h2>
            </div>
            <div className="mt-4">
              <CoordinationForm
                assignmentId={assignment.id}
                bookingReference={assignment.bookingReference}
                meetingPoint={assignment.meetingPoint}
                transportNotes={assignment.transportNotes}
              />
            </div>
          </div>

          <div>
            <div className="border-b border-outline/30 pb-3">
              <h2 className="font-serif text-[1.3rem] font-semibold text-foreground">
                {t.mitra.dashboard.availability}
              </h2>
            </div>
            <Ledger
              className="mt-2"
              rows={[
                {
                  label: "Your assistance fee",
                  value:
                    assignment.assistanceFeeInr > 0
                      ? formatLocalizedCurrencyINR(assignment.assistanceFeeInr, locale)
                      : "—",
                },
                {
                  label: t.mitra.assignments.language,
                  value: assignment.languageAssistanceRequired
                    ? assignment.preferredLanguage
                    : "—",
                },
                {
                  label: t.mitra.assignments.transportNotes,
                  value: assignment.transportNotes ?? "—",
                },
                {
                  label: t.mitra.assignments.instructions,
                  value: assignment.instructions ?? "—",
                },
              ]}
            />
          </div>
        </aside>
      </div>
    </PortalShell>
  );
}

export default function Page({ params }: { params: Promise<{ reference: string }> }) {
  return (
    <Suspense fallback={<PageSkeleton label="ASSIGNMENT" />}>
      <AssignmentRoute params={params} />
    </Suspense>
  );
}

async function AssignmentRoute({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  return <AssignmentDetail reference={reference} />;
}
