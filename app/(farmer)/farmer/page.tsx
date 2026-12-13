import { Suspense } from "react";
import { PortalShell } from "@/components/shared/PortalShell";
import { requirePortalRole } from "@/lib/rbac/guards";

async function FarmerPortalContent() {
  const ctx = await requirePortalRole(
    ["farmer", "host", "field_admin", "super_admin"],
    "/farmer"
  );

  return <PortalShell portalKey="farmer" user={ctx.profile} />;
}

export default function FarmerPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 text-sm text-muted-foreground">
          Verifying Farmer &amp; Host access…
        </div>
      }
    >
      <FarmerPortalContent />
    </Suspense>
  );
}
