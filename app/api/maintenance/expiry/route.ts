import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { authorizeMaintenanceCall } from "@/lib/maintenance/auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * The scheduled expiry sweep.
 *
 * `release_expired_capacity_holds()` cancels unanswered requests past
 * `hold_expires_at`, deletes their capacity holds and notifies the tourist. It is
 * idempotent: a second run over the same window returns 0 and changes nothing, so
 * an overlapping or retried schedule is harmless.
 *
 * The booking flow already calls the same function for the village it is about to
 * book, which means capacity self-heals without this route. This route exists so
 * the sweep also runs when nobody is booking.
 *
 * Authorisation is a shared secret, never a user session: the sweep is privileged
 * and must not be triggerable from a browser. GET and POST are both accepted
 * because cron providers differ.
 */
async function runSweep(request: Request) {
  const authorisation = authorizeMaintenanceCall(
    request.headers.get("authorization"),
    process.env.CRON_SECRET ?? process.env.MAINTENANCE_CRON_SECRET
  );

  if (!authorisation.ok) {
    return NextResponse.json(
      { error: authorisation.reason },
      { status: authorisation.status }
    );
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "sweep_unavailable" }, { status: 503 });
  }

  let released: number | null = null;

  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.rpc("release_expired_capacity_holds");

    if (error) {
      // The reason is logged server-side; the response stays generic.
      console.error("[maintenance/expiry] sweep failed:", error.message);
      return NextResponse.json({ error: "sweep_failed" }, { status: 502 });
    }

    released = typeof data === "number" ? data : null;
  } catch (error) {
    console.error(
      "[maintenance/expiry] sweep could not run:",
      error instanceof Error ? error.message : "unknown error"
    );
    return NextResponse.json({ error: "sweep_failed" }, { status: 502 });
  }

  return NextResponse.json({
    ok: true,
    released,
    ranAt: new Date().toISOString(),
  });
}

export async function GET(request: Request) {
  return runSweep(request);
}

export async function POST(request: Request) {
  return runSweep(request);
}
