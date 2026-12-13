import assert from "node:assert/strict";
import test from "node:test";

import { authorizeMaintenanceCall } from "../lib/maintenance/auth";

/**
 * The expiry sweep is privileged: it cancels unanswered requests and releases
 * seats. These tests pin the rule that an unconfigured secret fails closed and a
 * wrong secret is rejected, so the route can never be triggered from a browser.
 */

test("an unconfigured secret fails closed with 503", () => {
  const result = authorizeMaintenanceCall("Bearer anything", undefined);
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.status, 503);
    assert.equal(result.reason, "secret_not_configured");
  }
});

test("a blank secret is treated as unconfigured", () => {
  const result = authorizeMaintenanceCall("Bearer x", "   ");
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.status, 503);
});

test("a missing Authorization header is rejected", () => {
  for (const header of [null, undefined, ""]) {
    const result = authorizeMaintenanceCall(header, "s3cret");
    assert.equal(result.ok, false);
    if (!result.ok) assert.equal(result.status, 401);
  }
});

test("a non-bearer scheme is rejected", () => {
  const result = authorizeMaintenanceCall("Basic s3cret", "s3cret");
  assert.equal(result.ok, false);
});

test("a wrong secret of the same length is rejected", () => {
  const result = authorizeMaintenanceCall("Bearer s3cres", "s3cret");
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.reason, "unauthorized");
});

test("a wrong secret of a different length is rejected without throwing", () => {
  const result = authorizeMaintenanceCall("Bearer short", "a-much-longer-secret");
  assert.equal(result.ok, false);
});

test("the matching secret is accepted, including a lowercase scheme", () => {
  assert.equal(authorizeMaintenanceCall("Bearer s3cret", "s3cret").ok, true);
  assert.equal(authorizeMaintenanceCall("bearer s3cret", "s3cret").ok, true);
  assert.equal(authorizeMaintenanceCall("  Bearer   s3cret  ", "s3cret").ok, true);
});
