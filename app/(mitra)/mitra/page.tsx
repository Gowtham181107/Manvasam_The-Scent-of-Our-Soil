import { Suspense } from "react";
import { PortalShell } from "@/components/shared/PortalShell";
import { requirePortalRole } from "@/lib/rbac/guards";

async function MitraPortalContent() {
  const ctx = await requirePortalRole(
    ["mitra", "field_admin", "super_admin"],
    "/mitra"
  );

  return <PortalShell portalKey="mitra" user={ctx.profile} />;
}

export default function MitraPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
          Verifying Mitra access…
        </div>
      }
    >
      <MitraPortalContent />
    </Suspense>
  );
}
