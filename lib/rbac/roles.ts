import type { AppRole } from "@/types/domain";

export interface RolePolicy {
  code: AppRole;
  portalPath: string;
  selfRegistrable: boolean;
  requiresAdminApproval: boolean;
}

export const ROLE_POLICIES: Record<AppRole, RolePolicy> = {
  tourist: {
    code: "tourist",
    portalPath: "/",
    selfRegistrable: true,
    requiresAdminApproval: false,
  },
  mitra: {
    code: "mitra",
    portalPath: "/mitra",
    selfRegistrable: true,
    requiresAdminApproval: true,
  },
  farmer: {
    code: "farmer",
    portalPath: "/farmer",
    selfRegistrable: true,
    requiresAdminApproval: true,
  },
  host: {
    code: "host",
    portalPath: "/farmer",
    selfRegistrable: true,
    requiresAdminApproval: true,
  },
  field_admin: {
    code: "field_admin",
    portalPath: "/admin",
    selfRegistrable: false,
    requiresAdminApproval: true,
  },
  super_admin: {
    code: "super_admin",
    portalPath: "/admin",
    selfRegistrable: false,
    requiresAdminApproval: true,
  },
};

export const SELF_REGISTRABLE_ROLES: readonly AppRole[] = [
  "tourist",
  "mitra",
  "farmer",
  "host",
];

export const ADMIN_ROLES: readonly AppRole[] = ["field_admin", "super_admin"];

export function getDefaultPortalForRole(role: AppRole): string {
  return ROLE_POLICIES[role]?.portalPath ?? "/";
}
