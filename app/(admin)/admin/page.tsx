import { Suspense } from "react";
import { PortalShell } from "@/components/shared/PortalShell";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requirePortalRole } from "@/lib/rbac/guards";
import { hasPermission, PERMISSIONS } from "@/lib/rbac/permissions";

async function AdminPortalContent() {
  const ctx = await requirePortalRole(["field_admin", "super_admin"], "/admin");
  const isSuperAdmin = hasPermission(
    ctx.activeRoles,
    PERMISSIONS.PLATFORM_CONFIGURE
  );
  const canVerify = hasPermission(ctx.activeRoles, PERMISSIONS.FARMER_VERIFY);

  return (
    <PortalShell portalKey="admin" user={ctx.profile}>
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">
                Platform Super Administrator
              </CardTitle>
              <Badge variant={isSuperAdmin ? "forest" : "neutral"}>
                {isSuperAdmin ? "Authorised" : "Restricted"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Controls system roles, new village creation, technical configuration,
            financial summaries, and full security audit trails.
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg">
                Government / Field Administrator
              </CardTitle>
              <Badge variant={canVerify ? "forest" : "neutral"}>
                {canVerify ? "Authorised" : "Restricted"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Conducts village readiness assessments, verifies farmer/host/Mitra
            applications, monitors carrying capacity, and handles grievances.
          </CardContent>
        </Card>
      </div>
    </PortalShell>
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
          Verifying Administrator access…
        </div>
      }
    >
      <AdminPortalContent />
    </Suspense>
  );
}
