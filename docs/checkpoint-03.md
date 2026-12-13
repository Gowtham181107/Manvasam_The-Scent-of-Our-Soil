# MANVASAM — Checkpoint 3

**Date:** 13 December 2026
**Repository reviewed:** `kailesh-suresh/Manvasam_The-Scent-of-Our-Soil` @ `254b424`
**Classification:** **ENGINEERING COMPLETE — PILOT VALIDATION PENDING**

---

## 1. Executive summary

This pass validated the platform against the live Supabase project rather than
against type signatures, and closed the two engineering gaps that were still open.

What is now proven, with evidence: RLS isolation between roles, the consent and
sacred-knowledge constraints, the host visitor limit and the client price-write
guard, the shape of the capacity guard (row-locked), and the health endpoint's
failure reporting. What was implemented: a secured scheduled expiry sweep, real
404 and error boundaries, and a capacity-readiness marker so an unset capacity is
visible to an administrator instead of looking like a working cap.

What remains unproven: the four-role browser journey, because the demo password is
not in the repository and this environment has no network route to the database.
The project is therefore not declared pilot-ready.

## 2. Repository and database reviewed

- Commit `254b424` (checkpoint 2), working tree clean.
- Live project `manvasam-phase2` (`lulzfsazkydnttdsptxu`, `ap-south-1`), status
  `ACTIVE_HEALTHY`, PostgreSQL 17.12.
- Object counts match the repository: 32 tables, 2 views, 76 policies, 24
  functions, 33 triggers.

## 3. Changes implemented

| Change | File |
|---|---|
| Scheduled expiry sweep, secret-guarded, GET + POST | `app/api/maintenance/expiry/route.ts` |
| Cron authorisation, constant-time compare, fails closed | `lib/maintenance/auth.ts` |
| Daily cron entry (documented, not verified as deployed) | `vercel.json` |
| 404 page in the site's own voice | `app/not-found.tsx` |
| Error boundary that leaks nothing but the digest | `app/error.tsx` |
| Village capacity exposed to the admin register | `features/admin/repository.ts`, `app/(admin)/admin/page.tsx` |
| 7 tests for the maintenance authorisation | `tests/maintenance-auth.test.ts` |

No migration. No new dependency. No change to RLS, policies, triggers or the
booking rules.

## 4. Authenticated journey results by role

**Not executed.** No role-based browser session was possible, for two independent
reasons, both verified rather than assumed:

1. **Credentials.** The four demo accounts share a password that checkpoint 1
   records as deliberately not stored in the repository.
2. **Network.** `lulzfsazkydnttdsptxu.supabase.co` is not on this environment's
   egress allowlist (`network:host` → `not_allowlisted`), so the application built
   here cannot reach the database. `/api/health` confirms it:
   `{"supabaseConfigured":true,"databaseReachable":false}`.

| Role | Route | Expected | Actual |
|---|---|---|---|
| Tourist | `/`, `/villages`, `/villages/[slug]` | render catalogue | 200, but from the documented fallback baseline, not live rows |
| Tourist | `/bookings`, `/villages/[slug]/book` | redirect when signed out | 307 → `/login?redirectTo=…&reason=auth_required` |
| Farmer | `/farmer`, `/farmer/requests` | redirect when signed out | 307 → `/login` |
| Mitra | `/mitra`, `/mitra/assignments` | redirect when signed out | 307 → `/login` |
| Admin | `/admin`, `/admin/verifications`, `/admin/impact` | redirect when signed out | 307 → `/login` |

The redirect is the only part of these journeys that was actually exercised.

## 5. Booking lifecycle validation

Validated at the database layer, in transactions that were rolled back, with the
caller's JWT claims set inside the transaction so the guard's `auth.uid()` branch
ran as a real tourist:

| Scenario | Result |
|---|---|
| Tourist books 6 visitors against a host whose limit is 6 | **accepted** |
| Tourist books 7 visitors against the same host | **rejected** — `MANVASAM_CAPACITY_EXCEEDED: host accepts at most 6 visitors per session` |
| Tourist tries to set `total_amount_inr` and force `status='confirmed'` | **rejected** — `MANVASAM_BOOKING_DECISION_UNAUTHORISED` |
| Two bookings on the same nights, 6 + 1 visitors | **both accepted** — see §6 |

The capacity guard reads the village row `FOR UPDATE` before reserving, so
concurrent requests serialise on that row rather than both passing the check.

## 6. Capacity and concurrency findings

1. **The guard is transactional.** `reserve_booking_capacity()` locks the village
   row (`FOR UPDATE`), sweeps expired holds, then inserts per-night holds. Two
   simultaneous requests for the last seat cannot both succeed.
2. **A true concurrent race was not reproduced.** That needs two authenticated
   sessions holding the lock at once, which needs the running app and the demo
   password. The lock is verified by reading the deployed function, not by racing it.
3. **Aggregate capacity is inert on the live data.** All three villages have
   `daily_visitor_capacity = NULL`, so the per-night check
   (`held + requested > effective`) never fires. The host limit is per *request*,
   not cumulative: two requests of 6 visitors each for the same night are both
   accepted. This is not a code defect — it is a data gap, and the platform now
   says so in the admin register ("No daily capacity configured") instead of
   implying a cap exists.
4. **A soft-deleted or missing farmer silently skips both host checks** (paused
   and limit), because the lookup returns no row and the variables stay `NULL`.
   Narrow, but worth a migration if bookings can outlive a farmer profile.

## 7. Knowledge consent and publication validation

Enforced by CHECK constraints, verified by attempting the insert inside a
rolled-back transaction:

| Case | Result |
|---|---|
| `permission_level='public'`, no `consent_agreement_id` | **blocked** — `knowledge_public_requires_consent` |
| `permission_level='sacred_excluded'`, `is_published=true` | **blocked** — `knowledge_sacred_never_published` |
| `attributed_public` without consent | blocked by the same constraint |

Public visibility is additionally filtered in the repository to
`public`/`attributed_public`, `is_published`, `withdrawn_at IS NULL`,
`deleted_at IS NULL`. Knowledge rows on the live project: **0**, so every public
knowledge surface correctly shows its empty state. Nothing was seeded — the
archive stays empty until a custodian grants consent.

Consent withdrawal sets `withdrawn_at`, which removes the entry from both the
village page and `/knowledge` because both queries filter on it.

## 8. Security and RLS findings

| Check | Evidence |
|---|---|
| RLS coverage | enabled on 32 of 32 tables, 0 without |
| Tourist reading `farmer_profiles` | 0 rows |
| Tourist reading `bookings` / `audit_logs` | 0 rows |
| Tourist reading `village_custodian_public` | 1 row — the curated view only |
| Client price/status writes | blocked by the host-decision guard |
| Service-role key | server-only module, never imported into a client component |
| Maintenance endpoint | shared secret, constant-time compare, fails closed when unset |

Two observations rather than defects:

- **Verified stays inside an unverified village are publicly visible.** All three
  villages are `pending_verification`, yet each has one `verified` stay, which the
  public catalogue returns. Row-level verification is currently authoritative.
  If village-level readiness is meant to gate everything, that is a business rule
  to decide, not something to change quietly.
- **`bookings.farmer_id` is `ON DELETE SET NULL`**, which is what lets the host
  checks be skipped for an orphaned booking (see §6.4).

## 9. Live database connectivity

The failure is **network egress from the build environment**, not configuration,
availability or permissions:

- The project is `ACTIVE_HEALTHY` and answers SQL immediately.
- The sandbox proxy refuses the host outright (allowlist miss), which is why the
  application falls back within seconds instead of hanging.
- On a machine with normal internet access the same build will reach the database;
  `/api/health` is the one-line check (`databaseReachable: true`).

The bounded fetch from checkpoint 2 is retained: 6s for server queries, 4s in
middleware, unit-tested to abort a stalled request at exactly the timeout.

## 10. Scheduled maintenance

Implemented: `GET|POST /api/maintenance/expiry`, authorised by
`Authorization: Bearer $CRON_SECRET` (or `MAINTENANCE_CRON_SECRET`), calling
`release_expired_capacity_holds()` through the service-role client.

- **Idempotent.** The function cancels only rows past `hold_expires_at`, deletes
  their holds and writes one notification each; a second run returns 0.
- **Failures observable.** Non-2xx JSON plus a server-side log line; the response
  carries no internal detail.
- **Not browser-triggerable.** No session, cookie or role can authorise it.

`vercel.json` schedules it daily at 02:00 UTC. **This is not verified as active**:
no deployment exists, and the schedule only takes effect once the project is
deployed with `CRON_SECRET` set. Until then the sweep still runs opportunistically
inside every booking attempt, so capacity self-heals for active villages.

## 11. Pilot data readiness

Live state, per village (all three villages `pending_verification`, capacity unset):

| Village | Experiences | Stays | Food | Circuit | Attractions | Knowledge | Farmers |
|---|---|---|---|---|---|---|---|
| Kalrayan Hills | 2 (0 verified) | 1 (1 verified) | 1 | 1 | 2 | 0 | 1 |
| Sitheri Hills | 2 (0 verified) | 1 (1 verified) | 1 | 1 | 1 | 0 | 0 |
| Raghunathapuram | 2 (0 verified) | 1 (1 verified) | 1 | 1 | 1 | 0 | 0 |

To reach pilot readiness, in this order:

1. **Set a daily visitor capacity per village** — without it there is no aggregate
   cap (see §6.3). This is a field decision, not a code change.
2. **Verify the six experiences** as field officers inspect them; until then
   `/experiences` correctly shows its empty state.
3. **Onboard farmers for Sitheri Hills and Raghunathapuram** — both villages have
   no custodian profile, so no host can accept a booking there.
4. **Record consent before any knowledge is published.** The archive is empty by
   design; nothing should be seeded to make it look populated.

## 12. Test commands and actual results

```
npm run typecheck   clean
npm run lint        0 problems
npm test            44/44 (28 existing + 6 village identity + 3 bounded fetch + 7 maintenance)
npm run build       31 routes, /api/maintenance/expiry included
```

Database checks: 9 read-only or rolled-back queries against the live project
(object counts, RLS coverage, role impersonation, constraint probes, capacity
probes, per-village readiness). No row was created, changed or deleted.

## 13. Known limitations and unresolved defects

1. **The four-role browser journey is still unexecuted** — the single blocking
   item for pilot readiness.
2. **Aggregate capacity is unset** on all three villages (data, not code).
3. **Host checks are skipped for an orphaned booking** (`farmer_id` null).
4. **Expiry schedule is configured but not deployed.**
5. **No SMS/email/WhatsApp**; notifications are in-app only.
6. **Payments remain sandbox-only**, as the interface states.
7. **Duplicate-submission protection** relies on the client disabling the submit
   button plus the capacity check; there is no idempotency key on booking creation.

## 14. Deployment requirements

- Env: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_APP_URL`, and `CRON_SECRET` for the
  sweep.
- Migrations `202612090001` … `202612140007` applied in filename order (already
  applied on `manvasam-phase2`).
- A platform that runs the cron in `vercel.json`, or any scheduler that can send
  `Authorization: Bearer $CRON_SECRET` to `/api/maintenance/expiry`.

## 15. Recommended next actions

1. Run the four-role walkthrough with the demo password on a machine that can
   reach the project; record route, action, expected and actual per role.
2. Set daily visitor capacity for one village and re-run the two-booking probe to
   show the aggregate cap firing.
3. Decide whether an unverified village may publish verified catalogue rows.
4. Deploy, set `CRON_SECRET`, and confirm one manual sweep returns
   `{"ok":true,"released":0}` before trusting the schedule.
