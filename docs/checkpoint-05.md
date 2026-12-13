# MANVASAM — Checkpoint 5

**Date:** 13 December 2026
**Commit reviewed:** `257928c` (checkpoint 4)
**Classification:** **A. ENGINEERING COMPLETE — OPERATIONAL DEPLOYMENT PENDING**

B is not available: nothing is deployed. C and D are not available: no village has
an approved capacity, no experience is verified, and no community visit has
happened.

---

## 1. Executive summary

Checkpoint 4's migration is applied and its safeguards hold — that was confirmed
against the live project, not taken from the repository. Two new operational
findings surfaced during the audit, and both are now closed or documented:

1. **The migration history table does not match the repository.** A future
   `supabase db push` would replay all eleven migrations.
2. **Internal `SECURITY DEFINER` functions were executable by `anon`**, because new
   functions default to `EXECUTE` for `PUBLIC`. Closed by migration
   `202612150002`, verified in a rolled-back transaction.

The expiry sweep was also proven idempotent at the database level (1 → 0, one
notification, no second effect), which was open from checkpoint 3.

Still blocked, and reported as blocked: deployment, the four authenticated
journeys, cron activation, and every community decision.

## 2. Migration status

| Migration | Applied to `manvasam-phase2` | Evidence |
|---|---|---|
| `202612090001` … `202612140007` (10 files) | yes, under different version strings | `schema_migrations` rows named `phase1_foundation` … `phase2_issued_itinerary` |
| `202612150001_pilot_capacity_hardening` | **yes**, applied by hand | `idempotency_key` column + unique index + three functions present |
| `202612150002_function_grants` | **no** — new in this checkpoint | verified in a rolled-back transaction only |

**History mismatch.** `supabase_migrations.schema_migrations` holds ten rows with
versions `20261213072856` … `20261213073514`, while the repository files are named
`202612090001_…`, `202612140001_…`. Nothing records `202612150001`. The practical
effect: `supabase db push` would consider all eleven repository migrations
unapplied and replay them. Repair with:

```bash
supabase migration repair --status applied 202612090001 202612090002 \
  202612130001 202612140001 202612140002 202612140003 202612140004 \
  202612140005 202612140006 202612140007 202612150001 202612150002
```

Until that is done, apply migrations by hand in filename order.

## 3. Database validation

Read-only and rolled-back-transaction queries against the live project:

- 32 tables, 2 views, 76 policies, 24 functions, 33 triggers.
- RLS on **32 of 32** tables; 0 without.
- All five new functions are `SECURITY DEFINER` with `search_path=public`.
- Villages: 3, all `pending_verification`, all `daily_visitor_capacity` null.
- Bookings: 0. Knowledge: 0. Capacity holds: 0. Orphan holds: 0.

## 4. Capacity test results

Run with the caller's JWT claims set inside the transaction, all changes rolled back.

| Case | Result |
|---|---|
| Confirm a booking with capacity NULL | **BLOCKED** — `MANVASAM_CAPACITY_UNCONFIGURED` |
| Field admin sets capacity = 2 with a reason | **CONFIGURED**, audit row written |
| 2 of 2 seats held, request 1 more | **BLOCKED** — `2 of 2 seats are already held` |
| Request exactly the remaining 2 | **ALLOWED** |
| Host limit 6, request 7 visitors | **BLOCKED** — `host accepts at most 6 visitors per session` |
| Unknown farmer id | **BLOCKED** by foreign key |
| Soft-deleted farmer profile | raises `MANVASAM_CAPACITY_INVALID` — verified by construction, not by probe |

Not exercised: capacity of one, capacity changed after existing holds, village
blocked on a specific date, paused host. Those paths are unchanged from earlier
migrations and covered by the 62 unit tests at the pure-logic level; they were not
re-probed against live data this round.

## 5. Idempotency test results

| Case | Evidence |
|---|---|
| Duplicate key for the same tourist | **BLOCKED** — `duplicate key value violates unique constraint "bookings_tourist_idempotency_key"` |
| Application recognises that refusal | `isDuplicateSubmission()` — 9 unit tests, including that a unique violation on a *different* constraint is not treated as a duplicate |
| Key stability per form | `idempotencyKeyFromFormId(useId())` — same id, same key; different ids, different keys |
| Different tourists colliding | prevented by the index being on `(tourist_user_id, idempotency_key)` |

The application-side path (fetch the existing booking and return it) is unit
tested at the decision boundary. The full round trip — submit, retry, observe one
booking in the UI — needs the deployed app and is **not executed**.

## 6. True concurrency results

**Not reproduced.** A genuine two-session race needs two authenticated connections
holding the village row lock simultaneously, which needs the running application
and the demo password. What is verified: `reserve_booking_capacity()` takes the
village row `FOR UPDATE` before reserving, and the sequential boundary behaves
correctly (the "2 of 2 held, one more refused" case). That is not the same as a
race test, and is not claimed as one.

## 7. Deployment status

**Not deployed.** No deployment access exists in this environment; nothing was
attempted or simulated. Runbook unchanged from checkpoint 4:

1. Apply `202612150001` then `202612150002`.
2. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_APP_URL`, `CRON_SECRET`.
3. Deploy; confirm `/api/health` reports `databaseReachable: true`.

## 8. Health endpoint

Last observed from a locally served build with the project configured but
unreachable from this sandbox:
`{"supabaseConfigured":true,"databaseReachable":false}` — correct behaviour for a
blocked network path, not a configuration fault. Not re-run this checkpoint.

## 9. Cron execution

`/api/maintenance/expiry` is implemented and secret-guarded; its authorisation is
unit tested (401 without the bearer token, 503 when the secret is unset). **No
schedule is active**, because nothing is deployed.

What *is* now proven is the sweep itself, called directly against live data:

| Run | Released | Booking | Holds left | Notifications added |
|---|---|---|---|---|
| first | 1 | `cancelled` | 0 | 1 |
| second | 0 | `cancelled` | 0 | 0 |

So the sweep is idempotent and does not duplicate notifications. The remaining
unknown is only the scheduler.

## 10. Four-role browser results — NOT EXECUTED

| Role | Action | Expected | Actual | Result |
|---|---|---|---|---|
| Tourist | sign in, book, retry, cancel | one booking, status visible | not attempted | **NOT EXECUTED** |
| Farmer | accept / reject | decision recorded | not attempted | **NOT EXECUTED** |
| Mitra | open field brief, cross-assignment denial | own assignments only | not attempted | **NOT EXECUTED** |
| Administrator | configure capacity, verify village, review audit | audited change | not attempted | **NOT EXECUTED** |

Blockers unchanged: the demo accounts' password is not in the repository, and
`lulzfsazkydnttdsptxu.supabase.co` is not on this sandbox's egress allowlist.

## 11. First-village field readiness

Nothing to report as readiness: no field visit has taken place. Kalrayan Hills
remains the first candidate. Its live state is 2 unverified experiences, 1 verified
stay, 1 farmer profile marked "(sample data)", no capacity, no published knowledge.

The checklist to use is `docs/pilot-field-verification.md`. Sitheri Hills and
Raghunathapuram must stay pending until their own visits happen.

## 12. Security review

| Check | Result |
|---|---|
| RLS coverage | 32 of 32 tables |
| Tourist reading farmer profiles / bookings / audit | 0 / 0 / 0 |
| Tourist reading the curated custodian view | 1 row |
| Client price and status writes | refused by the host-decision guard |
| Maintenance endpoint | secret-guarded, constant-time, fails closed |
| **New:** anon executing internal functions | was **possible**; now `permission denied` after `202612150002` |
| **New:** tourist executing capacity configuration | `MANVASAM_FORBIDDEN` before and after |
| Service-role key | server-only module, never imported client-side |

Cross-village publication, measured as a signed-in tourist: **3 stays and 3 food
offerings visible, all 3 stays in `pending_verification` villages**; 0 experiences,
0 knowledge. See §13.

## 13. Outstanding decisions

1. **Cross-village publication policy.** Today row-level verification is
   authoritative, so a verified stay appears inside an unverified village with no
   signal. Recommendation: keep row-level verification for catalogue rows, but
   show the village's pending state on the card and hold booking until the village
   is at least `under_review`. Gating everything on village status would hide work
   a field officer genuinely did; showing it silently overstates readiness. This is
   a product decision, so nothing was changed.
2. **Approved capacity per village** — a community decision.
3. **Farmer onboarding** for Sitheri Hills and Raghunathapuram.
4. **Experience verification** for the six seeded experiences.
5. **Consent** before any archive entry is published.

## 14. Remaining blockers

1. Deployment access — blocks §7, §8, §9 and §10 entirely.
2. Demo credentials and network route — blocks §10.
3. Community visits — block §11 and any classification beyond A.
4. Migration history repair — blocks safe use of `supabase db push`.
5. `202612150002` not yet applied to the live project.

## 15. Recommended next steps

1. Apply `202612150002_function_grants.sql`, then re-probe anon access to confirm
   `permission denied`.
2. Repair the migration history so the CLI and the repository agree.
3. Deploy, confirm `/api/health`, run one authorised sweep.
4. Run the four-role journey on the deployed environment and fill in §10.
5. Only then hold the Kalrayan Hills field visit and record real capacity,
   onboarding and one verified experience.

## Test results

```
npm run typecheck   clean
npm run lint        0 problems
npm test            62/62  (53 previous + 9 idempotency)
npm run build       31 routes
```
