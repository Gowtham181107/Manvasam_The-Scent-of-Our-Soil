import { Suspense } from "react";
import Link from "next/link";
import { PortalShell } from "@/components/shared/PortalShell";
import { FarmerNav } from "@/components/shared/PortalNav";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert } from "@/components/ui/alert";
import { requirePortalRole } from "@/lib/rbac/guards";
import { getServerLocale } from "@/lib/i18n/locale-cookie";
import { getDictionary } from "@/lib/i18n/get-dictionary";
import { formatLocalizedCurrencyINR } from "@/lib/i18n/format";
import {
  countAwaitingHostDecision,
  countUpcomingConfirmed,
  summariseEarnings,
} from "@/lib/bookings/earnings";
import {
  getFarmerWorkspace,
  listFarmerExperiences,
  listIncomingRequests,
} from "@/features/farmers/repository";
import { listKnowledgeEntriesForCustodian } from "@/features/knowledge/repository";

async function FarmerDashboard() {
  const ctx = await requirePortalRole(
    ["farmer", "host", "field_admin", "super_admin"],
    "/farmer"
  );
  const locale = await getServerLocale();
  const t = getDictionary(locale);

  const workspace = await getFarmerWorkspace(ctx.userId);
  const bookings = workspace.farmerProfileId
    ? await listIncomingRequests(workspace.farmerProfileId)
    : [];
  const experiences = workspace.farmerProfileId
    ? await listFarmerExperiences(workspace.farmerProfileId)
    : [];
  const knowledge = await listKnowledgeEntriesForCustodian();

  const earnings = summariseEarnings(bookings);
  const awaiting = countAwaitingHostDecision(bookings);
  const today = new Date().toISOString().slice(0, 10);

  return (
    <PortalShell portalKey="farmer" user={ctx.profile}>
      <FarmerNav />

      <div className="mb-6">
        <h2 className="font-serif text-2xl font-bold text-foreground">
          {t.farmer.dashboard.title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t.farmer.dashboard.subtitle}
        </p>
      </div>

      {!workspace.farmerProfileId ? (
        <Alert variant="warning" className="mb-6">
          {t.farmer.dashboard.profileMissing}
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              {t.farmer.dashboard.incomingRequests}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-forest">{awaiting}</p>
            <Link href="/farmer/requests" className="mt-1 inline-block text-xs font-semibold text-forest hover:underline">
              {t.farmer.nav.requests} →
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              {t.farmer.dashboard.knowledgeEntries}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-forest">{knowledge.length}</p>
            <Link href="/farmer/knowledge" className="mt-1 inline-block text-xs font-semibold text-forest hover:underline">
              {t.farmer.nav.knowledge} →
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              {t.farmer.dashboard.activeExperiences}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-forest">
              {experiences.filter((item) => item.isActive).length}
            </p>
            <Link href="/farmer/experiences" className="mt-1 inline-block text-xs font-semibold text-forest hover:underline">
              {t.farmer.nav.experiences} →
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm text-muted-foreground">
              {t.farmer.dashboard.upcomingStays}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-forest">
              {countUpcomingConfirmed(bookings, today)}
            </p>
            <Link href="/farmer/earnings" className="mt-1 inline-block text-xs font-semibold text-forest hover:underline">
              {t.farmer.nav.earnings} →
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t.farmer.dashboard.profileHeading}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              <span className="font-semibold text-foreground">{t.farmer.dashboard.village}:</span>{" "}
              {workspace.villageName ?? "—"}
            </p>
            <p>
              <span className="font-semibold text-foreground">{t.farmer.dashboard.verification}:</span>{" "}
              <Badge variant={workspace.verificationStatus === "verified" ? "forest" : "gold"}>
                {workspace.verificationStatus ?? "not_onboarded"}
              </Badge>
            </p>
            <p>
              <span className="font-semibold text-foreground">{t.farmer.dashboard.capacity}:</span>{" "}
              {workspace.maxVisitorsPerSession ?? "—"}
            </p>
            <p>
              <span className="font-semibold text-foreground">{t.farmer.dashboard.accepting}:</span>{" "}
              {workspace.isAcceptingBookings
                ? t.farmer.dashboard.acceptingYes
                : t.farmer.dashboard.acceptingNo}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t.farmer.earnings.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              <span className="font-semibold text-foreground">{t.farmer.earnings.settledTotal}:</span>{" "}
              {formatLocalizedCurrencyINR(earnings.completedInr, locale)}
            </p>
            <p>
              <span className="font-semibold text-foreground">{t.farmer.earnings.pendingTotal}:</span>{" "}
              {formatLocalizedCurrencyINR(earnings.pendingInr, locale)}
            </p>
            <Link href="/farmer/earnings" className="inline-block text-xs font-semibold text-forest hover:underline">
              {t.farmer.earnings.perBooking} →
            </Link>
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function FarmerPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
          Loading your workspace…
        </div>
      }
    >
      <FarmerDashboard />
    </Suspense>
  );
}
