import assert from "node:assert/strict";
import test from "node:test";
import { evaluatePortalAccess } from "../lib/rbac/authorization";
import { sanitizeRedirectPath } from "../lib/security/redirect";

test("sanitizeRedirectPath accepts safe internal paths and rejects open redirects", () => {
  assert.equal(sanitizeRedirectPath("/farmer"), "/farmer");
  assert.equal(sanitizeRedirectPath("/villages/kalrayan-hills?tab=overview#top"), "/villages/kalrayan-hills?tab=overview#top");
  assert.equal(sanitizeRedirectPath(undefined, "/mitra"), "/mitra");
  assert.equal(sanitizeRedirectPath("", "/mitra"), "/mitra");
  assert.equal(sanitizeRedirectPath("//evil.example/phish", "/"), "/");
  assert.equal(sanitizeRedirectPath("/\\evil.example", "/"), "/");
  assert.equal(sanitizeRedirectPath("https://evil.example/login", "/"), "/");
  assert.equal(sanitizeRedirectPath("javascript:alert(1)", "/"), "/");
});

test("evaluatePortalAccess blocks pending_approval non-admins from other portals and /admin", () => {
  assert.deepEqual(
    evaluatePortalAccess(
      { primaryRole: "farmer", accountStatus: "pending_approval" },
      [],
      ["farmer", "host", "field_admin", "super_admin"]
    ),
    { allowed: true }
  );

  assert.deepEqual(
    evaluatePortalAccess(
      { primaryRole: "farmer", accountStatus: "pending_approval" },
      [],
      ["field_admin", "super_admin"]
    ),
    { allowed: false, redirectTo: "/farmer?notice=unauthorized_portal" }
  );

  assert.deepEqual(
    evaluatePortalAccess(
      { primaryRole: "farmer", accountStatus: "pending_approval" },
      [],
      ["mitra", "field_admin", "super_admin"]
    ),
    { allowed: false, redirectTo: "/farmer?notice=unauthorized_portal" }
  );

  assert.deepEqual(
    evaluatePortalAccess(
      { primaryRole: "field_admin", accountStatus: "pending_approval" },
      [],
      ["field_admin", "super_admin"]
    ),
    { allowed: false, redirectTo: "/login?reason=account_inactive" }
  );
});

test("evaluatePortalAccess enforces active status and active role membership", () => {
  assert.deepEqual(
    evaluatePortalAccess(
      { primaryRole: "farmer", accountStatus: "suspended" },
      ["farmer"],
      ["farmer", "host"]
    ),
    { allowed: false, redirectTo: "/login?reason=account_inactive" }
  );

  assert.deepEqual(
    evaluatePortalAccess(
      { primaryRole: "tourist", accountStatus: "active" },
      ["tourist"],
      ["mitra", "field_admin"]
    ),
    { allowed: false, redirectTo: "/?notice=unauthorized_portal" }
  );

  assert.deepEqual(
    evaluatePortalAccess(
      { primaryRole: "field_admin", accountStatus: "active" },
      ["field_admin"],
      ["field_admin", "super_admin"]
    ),
    { allowed: true }
  );
});
