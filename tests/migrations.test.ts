import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Migration hygiene.
 *
 * The live project is migrated by hand, in filename order, so the filenames are
 * the deployment contract. These tests fail loudly if a migration is added with a
 * malformed name, a duplicate version, or out of sequence — the three ways the
 * ordering assumption can quietly break.
 */

const MIGRATIONS_DIR = path.resolve(process.cwd(), "supabase/migrations");

function migrationFiles(): string[] {
  return readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith(".sql"))
    .sort();
}

test("the migrations directory is present and non-empty", () => {
  const files = migrationFiles();
  assert.ok(files.length >= 12, `expected at least 12 migrations, found ${files.length}`);
});

function versionOf(file: string): string {
  return file.split("_")[0];
}

test("every migration is named <version>_<snake_case>.sql", () => {
  for (const file of migrationFiles()) {
    // Repository versions are 12 digits (YYYYMMDD + sequence); the live project's
    // legacy history rows use 14. Both are accepted here so the mismatch is
    // visible in the reconciliation, not hidden by a test.
    assert.match(
      file,
      /^\d{12,14}_[a-z0-9_]+\.sql$/,
      `${file} does not follow the naming contract`
    );
  }
});

test("versions are unique", () => {
  const versions = migrationFiles().map(versionOf);
  assert.equal(new Set(versions).size, versions.length, "duplicate migration version");
});

test("filename order is version order", () => {
  const versions = migrationFiles().map(versionOf);
  const sorted = [...versions].sort();
  assert.deepEqual(versions, sorted, "migrations are not in version order");
});

test("the capacity and privilege hardening migrations are present", () => {
  const files = migrationFiles();
  assert.ok(
    files.some((file) => file.includes("pilot_capacity_hardening")),
    "capacity hardening migration missing"
  );
  assert.ok(
    files.some((file) => file.includes("function_grants")),
    "function privilege migration missing"
  );
});

test("no migration rewrites an already-applied one by resetting the schema", () => {
  for (const file of migrationFiles()) {
    const sql = readFileSync(path.join(MIGRATIONS_DIR, file), "utf8").toLowerCase();
    assert.ok(!sql.includes("drop database"), `${file} drops the database`);
    assert.ok(!sql.includes("truncate table"), `${file} truncates a table`);
    assert.ok(!sql.includes("drop schema public"), `${file} drops the schema`);
  }
});

test("the capacity guard migration keeps its confirmation gate", () => {
  const file = migrationFiles().find((name) => name.includes("pilot_capacity_hardening"));
  assert.ok(file, "capacity hardening migration missing");
  const sql = readFileSync(path.join(MIGRATIONS_DIR, file as string), "utf8");

  assert.match(sql, /assert_village_capacity_configured/, "confirmation gate missing");
  assert.match(sql, /idempotency_key/, "idempotency column missing");
  assert.match(sql, /configure_village_capacity/, "capacity configuration RPC missing");
});
