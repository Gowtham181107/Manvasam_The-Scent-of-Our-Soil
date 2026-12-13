import type { AppRole } from "@/types/domain";

export const PERMISSIONS = {
  VILLAGE_VIEW_PUBLIC: "village:view_public",
  VILLAGE_CREATE: "village:create",
  VILLAGE_ASSESS_READINESS: "village:assess_readiness",
  FARMER_MANAGE_OWN: "farmer:manage_own",
  FARMER_VERIFY: "farmer:verify",
  HOST_MANAGE_OWN: "host:manage_own",
  HOST_VERIFY: "host:verify",
  MITRA_MANAGE_OWN: "mitra:manage_own",
  MITRA_VERIFY: "mitra:verify",
  USER_MANAGE_ROLES: "user:manage_roles",
  AUDIT_READ_OPERATIONAL: "audit:read_operational",
  AUDIT_READ_ALL: "audit:read_all",
  PLATFORM_CONFIGURE: "platform:configure",
} as const;

export type PermissionCode = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ROLE_PERMISSION_MATRIX: Record<AppRole, readonly PermissionCode[]> = {
  tourist: [PERMISSIONS.VILLAGE_VIEW_PUBLIC],
  mitra: [PERMISSIONS.VILLAGE_VIEW_PUBLIC, PERMISSIONS.MITRA_MANAGE_OWN],
  farmer: [PERMISSIONS.VILLAGE_VIEW_PUBLIC, PERMISSIONS.FARMER_MANAGE_OWN],
  host: [PERMISSIONS.VILLAGE_VIEW_PUBLIC, PERMISSIONS.HOST_MANAGE_OWN],
  field_admin: [
    PERMISSIONS.VILLAGE_VIEW_PUBLIC,
    PERMISSIONS.VILLAGE_ASSESS_READINESS,
    PERMISSIONS.FARMER_VERIFY,
    PERMISSIONS.HOST_VERIFY,
    PERMISSIONS.MITRA_VERIFY,
    PERMISSIONS.AUDIT_READ_OPERATIONAL,
  ],
  super_admin: [
    PERMISSIONS.VILLAGE_VIEW_PUBLIC,
    PERMISSIONS.VILLAGE_CREATE,
    PERMISSIONS.VILLAGE_ASSESS_READINESS,
    PERMISSIONS.FARMER_VERIFY,
    PERMISSIONS.HOST_VERIFY,
    PERMISSIONS.MITRA_VERIFY,
    PERMISSIONS.USER_MANAGE_ROLES,
    PERMISSIONS.AUDIT_READ_OPERATIONAL,
    PERMISSIONS.AUDIT_READ_ALL,
    PERMISSIONS.PLATFORM_CONFIGURE,
  ],
};

export function hasPermission(
  activeRoles: readonly AppRole[],
  required: PermissionCode
): boolean {
  return activeRoles.some((role) =>
    ROLE_PERMISSION_MATRIX[role]?.includes(required)
  );
}
