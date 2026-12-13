/**
 * Development-only seed script for MANVASAM role test accounts.
 * Never run against production environments.
 *
 * Prerequisites:
 *   1. .env.local configured with NEXT_PUBLIC_SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY
 *   2. supabase/migrations/202612090001_phase1_foundation.sql applied
 *   3. supabase/seed.sql applied (so roles and pilot villages exist)
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed development users in production.");
  process.exit(1);
}

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) {
    throw new Error(".env.local not found in project root.");
  }
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const value = trimmed.slice(eqIndex + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadEnvLocal();

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const supabaseUrl = rawUrl.replace(/\/rest\/v1\/?$/i, "").replace(/\/+$/, "");
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local.");
  process.exit(1);
}

const DEV_PASSWORD = process.env.MANVASAM_DEV_SEED_PASSWORD || "ManvasamDev!2026";

const DEV_ACCOUNTS = [
  {
    email: "tourist.demo@manvasam.local",
    fullName: "Dev Tourist Account",
    role: "tourist",
    language: "en",
  },
  {
    email: "mitra.demo@manvasam.local",
    fullName: "Dev Mitra Coordinator",
    role: "mitra",
    language: "ta",
  },
  {
    email: "farmer.demo@manvasam.local",
    fullName: "Dev Farmer Custodian",
    role: "farmer",
    language: "ta",
  },
  {
    email: "host.demo@manvasam.local",
    fullName: "Dev Rural Host",
    role: "host",
    language: "ta",
  },
  {
    email: "fieldadmin.demo@manvasam.local",
    fullName: "Dev Government Field Admin",
    role: "field_admin",
    language: "en",
  },
  {
    email: "superadmin.demo@manvasam.local",
    fullName: "Dev Platform Super Admin",
    role: "super_admin",
    language: "en",
  },
];

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function main() {
  const { data: village, error: villageError } = await supabase
    .from("villages")
    .select("id, slug")
    .eq("slug", "kalrayan-hills")
    .maybeSingle();

  if (villageError || !village) {
    throw new Error(
      `Pilot village 'kalrayan-hills' not found. Apply migration + supabase/seed.sql first. ${villageError?.message ?? ""}`
    );
  }

  const { data: existingUsersPage, error: listError } =
    await supabase.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (listError) {
    throw listError;
  }

  for (const acct of DEV_ACCOUNTS) {
    const existing = existingUsersPage.users.find(
      (u) => u.email?.toLowerCase() === acct.email.toLowerCase()
    );

    let userId;
    if (existing) {
      userId = existing.id;
      const { error: updateAuthErr } = await supabase.auth.admin.updateUserById(
        userId,
        { password: DEV_PASSWORD, email_confirm: true }
      );
      if (updateAuthErr) throw updateAuthErr;
    } else {
      const { data: created, error: createErr } =
        await supabase.auth.admin.createUser({
          email: acct.email,
          password: DEV_PASSWORD,
          email_confirm: true,
          user_metadata: {
            full_name: acct.fullName,
            intended_role: acct.role === "super_admin" || acct.role === "field_admin" ? "tourist" : acct.role,
            preferred_language: acct.language,
            privacy_notice_version: "2026-phase1-dev-seed",
          },
        });
      if (createErr || !created.user) {
        throw createErr ?? new Error(`Failed creating ${acct.email}`);
      }
      userId = created.user.id;
    }

    // Ensure profile & exact dev role are active for testing portal access
    const { error: profileErr } = await supabase
      .from("user_profiles")
      .update({
        full_name: acct.fullName,
        primary_role: acct.role,
        account_status: "active",
        preferred_language: acct.language,
      })
      .eq("id", userId);
    if (profileErr) throw profileErr;

    const { error: roleErr } = await supabase.from("user_roles").upsert(
      {
        user_id: userId,
        role_code: acct.role,
        is_active: true,
        granted_at: new Date().toISOString(),
      },
      { onConflict: "user_id,role_code" }
    );
    if (roleErr) throw roleErr;

    if (acct.role === "farmer") {
      await supabase.from("farmer_profiles").upsert(
        {
          user_id: userId,
          village_id: village.id,
          farm_name: "Sample Hill Millet Plot (Dev Only)",
          agricultural_speciality: "Hill millets & traditional seed stewardship (sample)",
          verification_status: "pending_verification",
          is_accepting_bookings: false,
          verification_metadata: { dev_seed: true },
        },
        { onConflict: "user_id" }
      );
    }

    if (acct.role === "host") {
      await supabase.from("host_profiles").upsert(
        {
          user_id: userId,
          village_id: village.id,
          property_name: "Sample Rural Homestay (Dev Only)",
          accommodation_type: "homestay",
          verification_status: "pending_verification",
          is_active_listing: false,
          verification_metadata: { dev_seed: true },
        },
        { onConflict: "user_id" }
      );
    }

    if (acct.role === "mitra") {
      await supabase.from("mitra_profiles").upsert(
        {
          user_id: userId,
          primary_village_id: village.id,
          languages_spoken: ["ta", "en"],
          verification_status: "pending_verification",
          is_active_mitra: false,
          verification_metadata: { dev_seed: true },
        },
        { onConflict: "user_id" }
      );
    }

    console.log(`Seeded ${acct.role.padEnd(12)} -> ${acct.email}`);
  }

  console.log("\nDone. All dev-only accounts use password from MANVASAM_DEV_SEED_PASSWORD (default: ManvasamDev!2026).");
}

main().catch((err) => {
  console.error("Dev user seeding failed:", err.message ?? err);
  process.exit(1);
});
