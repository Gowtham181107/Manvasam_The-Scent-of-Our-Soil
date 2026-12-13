import { timingSafeEqual } from "node:crypto";

/**
 * Authorisation for scheduled maintenance calls.
 *
 * The expiry sweep is privileged: it cancels unanswered requests and releases
 * their seats. It must never be reachable from a browser session, so the route
 * requires a shared secret in an `Authorization: Bearer` header — the same shape
 * Vercel Cron sends when `CRON_SECRET` is configured.
 *
 * Pure and dependency-free so the decision can be unit tested without a server.
 */

export type MaintenanceAuthorisation =
  | { ok: true }
  | { ok: false; status: 401 | 503; reason: "unauthorized" | "secret_not_configured" };

function constantTimeEquals(candidate: string, expected: string): boolean {
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function authorizeMaintenanceCall(
  authorizationHeader: string | null | undefined,
  secret: string | null | undefined
): MaintenanceAuthorisation {
  if (!secret || secret.trim().length === 0) {
    // Fail closed: an unconfigured secret must not mean "open to everyone".
    return { ok: false, status: 503, reason: "secret_not_configured" };
  }

  if (!authorizationHeader) {
    return { ok: false, status: 401, reason: "unauthorized" };
  }

  const match = /^Bearer\s+(.+)$/i.exec(authorizationHeader.trim());
  if (!match) {
    return { ok: false, status: 401, reason: "unauthorized" };
  }

  if (!constantTimeEquals(match[1], secret)) {
    return { ok: false, status: 401, reason: "unauthorized" };
  }

  return { ok: true };
}
