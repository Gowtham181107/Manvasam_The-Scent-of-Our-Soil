import type { AppRole, UserProfile } from "../../types/domain";
import { ADMIN_ROLES, getDefaultPortalForRole } from "./roles";

export type PortalAccessDecision =
  | { allowed: true }
  | { allowed: false; redirectTo: string };

/**
 * Pure RBAC portal access decision shared by server guards and unit tests.
 * Ensures pending-approval users can only view their own intended non-admin portal shell
 * and never bypass portal role checks onto `/admin` or another role's portal.
 */
export function evaluatePortalAccess(
  profile: Pick<UserProfile, "primaryRole" | "accountStatus">,
  activeRoles: readonly AppRole[],
  allowedRoles: readonly AppRole[]
): PortalAccessDecision {
  if (profile.accountStatus === "pending_approval") {
    const isAdminPrimary = ADMIN_ROLES.includes(profile.primaryRole);
    if (!isAdminPrimary && allowedRoles.includes(profile.primaryRole)) {
      return { allowed: true };
    }
    const fallbackPortal = isAdminPrimary
      ? "/login?reason=account_inactive"
      : `${getDefaultPortalForRole(profile.primaryRole)}?notice=unauthorized_portal`;
    return { allowed: false, redirectTo: fallbackPortal };
  }

  if (profile.accountStatus !== "active") {
    return { allowed: false, redirectTo: "/login?reason=account_inactive" };
  }

  const authorized = activeRoles.some((role) => allowedRoles.includes(role));
  if (!authorized) {
    const fallbackPortal = getDefaultPortalForRole(profile.primaryRole);
    return {
      allowed: false,
      redirectTo: `${fallbackPortal}?notice=unauthorized_portal`,
    };
  }

  return { allowed: true };
}
