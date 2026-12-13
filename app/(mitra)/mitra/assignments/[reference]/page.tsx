import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PortalShell } from "@/components/shared/PortalShell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedDate } from "@/lib/i18n/format";
import { availableAssignmentActions } from "@/lib/bookings/assignment-machine";
import { buildItinerary } from "@/lib/bookings/itinerary";
import { getMitraAssignment, getMitraWorkspace } from "@/features/mitra/repository";
import { getVillageBookingOptions } from "@/features/tourist/repository";
import { getIssuedItinerary } from "@/features/bookings/repository";
import { CoordinationForm, AssignmentStatusForm } from "@/features/mitra/MitraForms";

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
        <Alert variant="warning">{t.mitra.assignments.notFound}</Alert>
        <Link
          href="/mitra/assignments"
          className="mt-4 inline-block text-sm text-forest hover:underline"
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
    morning: "Morning",
    afternoon: "Afternoon",
    evening: "Evening",
    night: "Night",
  };

  return (
    <PortalShell portalKey="mitra" user={ctx.profile}>
      <Link
        href="/mitra/assignments"
        className="inline-flex items-center gap-1.5 font-label text-muted-foreground transition-botanical hover:text-terracotta-deep"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {t.mitra.assignments.backToList}
      </Link>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-serif text-[1.9rem] leading-tight font-semibold tracking-[-0.5px] text-foreground">
          {assignment.bookingReference}
        </h2>
        <Badge variant={assignment.status === "completed" ? "forest" : "gold"}>
          {assignment.status.replace(/_/g, " ")}
        </Badge>
      </div>

      <p className="mb-6 text-sm text-muted-foreground">
        {assignment.arrivalDate ? formatLocalizedDate(assignment.arrivalDate, locale) : "—"}
        {" → "}
        {assignment.departureDate ? formatLocalizedDate(assignment.departureDate, locale) : "—"}
        {" · "}
        {assignment.visitorCount ?? 0} {t.mitra.assignments.visitors}
      </p>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t.mitra.assignments.statusLabel}</CardTitle>
          </CardHeader>
          <CardContent>
            <AssignmentStatusForm
              assignmentId={assignment.id}
              bookingReference={assignment.bookingReference}
              actions={availableAssignmentActions(assignment.status)}
            />
            {assignment.instructions ? (
              <p className="mt-4 text-sm text-muted-foreground">
                <span className="font-semibold text-foreground">
                  {t.mitra.assignments.instructions}:
                </span>{" "}
                {assignment.instructions}
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t.mitra.assignments.itinerary}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {(issued.length > 0
              ? issued.map((item) => ({
                  slot: item.slot,
                  title: item.title,
                  detail: item.detail,
                  isVerified: item.isVerified,
                }))
              : itinerary
            ).map((stop) => (
              <div key={stop.slot} className="border-b border-border pb-2 last:border-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {slotLabel[stop.slot]}
                </p>
                <p className="font-medium text-foreground">{stop.title}</p>
                {stop.detail ? (
                  <p className="text-xs text-muted-foreground">{stop.detail}</p>
                ) : null}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t.mitra.assignments.meetingPoint}</CardTitle>
          </CardHeader>
          <CardContent>
            <CoordinationForm
              assignmentId={assignment.id}
              bookingReference={assignment.bookingReference}
              meetingPoint={assignment.meetingPoint}
              transportNotes={assignment.transportNotes}
            />
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function Page({ params }: { params: Promise<{ reference: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
          Loading assignment…
        </div>
      }
    >
      <AssignmentRoute params={params} />
    </Suspense>
  );
}

async function AssignmentRoute({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  return <AssignmentDetail reference={reference} />;
}
