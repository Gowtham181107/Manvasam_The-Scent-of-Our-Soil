# MANVASAM — Checkpoint 4

**Date:** 13 December 2026
**Commit reviewed:** `d6d1abf` (checkpoint 3)
**Classification:** **A. ENGINEERING COMPLETE — PILOT VALIDATION PENDING**

Classification B is not available yet: no village has an approved capacity, no
experience is verified, and no authenticated journey has been run. Classification
C is not available for the same reasons. The engineering is now closed; the pilot
validation is not.

---

## 1. Executive summary

Checkpoint 3 left three booking-safeguard gaps and one operational gap. The
safeguards are now implemented, and each one was exercised against the live
database inside a rolled-back transaction — not merely compiled.

The central change: **a missing capacity is no longer indistinguishable from an
unlimited one.** A village with no configured capacity can still receive a request
— a visitor asking is harmless — but the database now refuses to confirm it, and
refuses to mark the village verified, until a field officer records an approved
number and the reason behind it.

Still blocked, and reported as such: the four-role browser journey (no demo
password, no network route from this environment), deployment (no access), and
capacity values themselves (a community decision, not a code change).

## 2. Changes implemented

| Area | Change | File |
|---|---|---|
| Capacity gate | `assert_village_capacity_configured()`, called on every transition into `confirmed` | `supabase/migrations/202612150001_pilot_capacity_hardening.sql` |
| Host integrity | `reserve_booking_capacity()` now raises when a named host profile is missing or withdrawn | same |
| Idempotency | `bookings.idempotency_key` + unique index per tourist; duplicate submit returns the original request | same, `features/bookings/*` |
| Admin capacity workflow | `configure_village_capacity()` — positive integers only, mandatory reason, audit row in the same transaction | same |
| Village verification | `set_village_verification()` — refuses `verified` while capacity is unset, audited | same |
| Admin UI | capacity and verification forms inside the village register | `app/(admin)/admin/page.tsx`, `features/admin/AdminForms.tsx` |
| Booking UI | stable per-form idempotency key; explicit "capacity not configured" notice | `features/bookings/BookingRequestForm.tsx` |
| Policy module | capacity rules expressed once, unit tested | `lib/bookings/capacity-policy.ts`, `tests/capacity-policy.test.ts` |
| Failure clarity | a missing migration is reported as an operational fact, never as a schema detail | `features/bookings/repository.ts`, `features/admin/actions.ts` |

**The migration has not been applied to the live project.** It was verified by
running it and its probes inside a transaction that was rolled back. See §9.

## 3. Capacity safeguards — verified behaviour

Run against `manvasam-phase2`, with the caller's JWT claims set inside the
transaction so the guards took their authenticated branch. All changes rolled back.

| # | Scenario | Observed |
|---|---|---|
| 1 | Confirm a booking while the village capacity is NULL | **BLOCKED** — `MANVASAM_CAPACITY_UNCONFIGURED: this village has no daily visitor capacity configured` |
| 2 | Field administrator sets capacity = 2 with a reason | **CONFIGURED** (audit row written) |
| 3 | Request 1 visitor when 2 of 2 seats are already held | **BLOCKED** — `MANVASAM_CAPACITY_EXCEEDED: 2 of 2 seats are already held on …` |
| 4 | Request exactly the remaining capacity (2 of 2) | **ALLOWED** |
| 5 | Book against a farmer id that does not exist | **BLOCKED** by the foreign key |
| 6 | Duplicate submission with the same idempotency key | **BLOCKED** — `duplicate key value violates unique constraint "bookings_tourist_idempotency_key"` |

Scenario 3 is the one checkpoint 3 could not demonstrate: the aggregate cap now
actually fires once a capacity exists.

Scenario 5 nuance, stated precisely: the foreign key already refuses a farmer id
that never existed. The new guard covers the case the key cannot — a profile that
still exists but is soft-deleted (`deleted_at` set) — by raising
`MANVASAM_CAPACITY_INVALID` instead of silently skipping the paused check and the
visitor limit. That path is verified by construction, not by a separate probe.

## 4. Idempotency and concurrency

- **Idempotency is server-enforced.** The key is generated from `useId()` per
  rendered form, so a double click, a refresh, or a retry of the same attempt
  carries the same key. The unique index refuses the second row and the repository
  returns the request that already exists, so the visitor sees one booking
  reference, not two.
- **Concurrency still serialises on the village row.** `reserve_booking_capacity()`
  keeps its `FOR UPDATE` lock; two requests for the last seat cannot both pass.
- **A true two-session race is still not reproduced.** That needs the running app
  and the demo password. What is proven: the lock exists in the deployed function,
  and the sequential boundary behaves correctly (scenarios 3 and 4).

## 5. Village verification readiness

Live state, unchanged by this work:

| Village | Status | Capacity | Experiences | Stays | Farmer profile |
|---|---|---|---|---|---|
| Kalrayan Hills | `pending_verification` | not configured | 2, none verified | 1 verified | 1 ("Demo Hill Farm (sample data)") |
| Sitheri Hills | `pending_verification` | not configured | 2, none verified | 1 verified | none |
| Raghunathapuram | `pending_verification` | not configured | 2, none verified | 1 verified | none |

Each village now needs, in order: an approved capacity with a recorded reason,
then verification, then at least one verified experience, then a farmer profile
for the two villages that have none.

## 6. Community onboarding readiness

Nothing was invented. No farmer, price, capacity, consent or testimonial was
created to make a screen look complete. The onboarding workflow that now exists is
the administrator path: configure capacity → record verification → the audit trail
holds who decided what, when, and why.

The field checklist for the actual community conversation is
`docs/pilot-field-verification.md`.

## 7. Consent and cultural safeguards

Unchanged, and re-verified this pass: a public knowledge entry without a consent
agreement is refused by `knowledge_public_requires_consent`; `sacred_excluded`
with `is_published = true` is refused by `knowledge_sacred_never_published`;
consent withdrawal removes the entry from both the village page and `/knowledge`
because both filter `withdrawn_at IS NULL`. The archive still holds **0 entries**,
which is the correct state until a custodian grants consent.

Administrative visibility improved: village verification and capacity changes now
write to `audit_logs` and appear in the admin accountability trail.

## 8. Deployment status

**Not deployed.** No deployment access exists in this environment, and no
deployment was attempted or simulated.

To deploy:

1. Apply `202612150001_pilot_capacity_hardening.sql` after `202612140007`.
2. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_APP_URL`, `CRON_SECRET`.
3. Deploy, then confirm `/api/health` reports `databaseReachable: true`.
4. Confirm `/api/maintenance/expiry` returns 401 without the bearer secret and
   `{"ok":true,"released":0}` with it.

## 9. Migration status — read this before deploying

The migration is in the repository and was executed against the live database
**inside a transaction that was rolled back**, which is how the behaviour in §3 was
observed. It is **not** applied to `manvasam-phase2`.

Until it is applied, the admin capacity form will answer: *"This deployment is
missing migration 202612150001_pilot_capacity_hardening. Apply it, then try
again."* — and the booking form will answer: *"Booking is not available on this
deployment yet."* That is deliberate: a missing schema is an operational fact, not
a visitor-facing stack trace.

## 10. Scheduled maintenance

`/api/maintenance/expiry` remains implemented and secret-guarded. It is **not
active**: no deployment exists, so no schedule is running. One authorised run
after deployment will confirm the sweep returns `released: 0` on clean data and
that a second run returns `released: 0` again (idempotent).

## 11. Four-role browser validation — NOT EXECUTED

| Role | Action | Expected | Actual | Result |
|---|---|---|---|---|
| Tourist | sign in, browse, book | catalogue → request → status | not attempted | **NOT EXECUTED** |
| Farmer | accept/reject a request | decision recorded | not attempted | **NOT EXECUTED** |
| Mitra | open an assigned visit | field brief visible | not attempted | **NOT EXECUTED** |
| Admin | configure capacity, verify | audited change | not attempted | **NOT EXECUTED** |

Blockers, unchanged and verified: the demo accounts share a password that is not
in the repository, and `lulzfsazkydnttdsptxu.supabase.co` is not on this
environment's egress allowlist. Route-level RBAC remains verified (`307 → /login`).

## 12. Security findings

- RLS on **32 of 32** tables; 0 without.
- A tourist reads 0 farmer profiles, 0 bookings, 0 audit rows, and 1 row from the
  curated `village_custodian_public` view.
- Client price and status writes remain refused by the host-decision guard.
- The maintenance route is secret-guarded, constant-time compared, and fails closed.
- New: capacity and verification changes are audited, and restricted to field and
  super administrators inside the database, not only in the UI.
- Open observation, unchanged: a verified stay inside an unverified village is
  still publicly visible. Row-level verification is currently authoritative. That
  is a business rule for the owner to decide.

## 13. Test results

```
npm run typecheck   clean
npm run lint        0 problems
npm test            53/53  (37 previous + 9 capacity policy + 7 maintenance re-run)
npm run build       31 routes
```

Database verification: 1 read-only inventory query and 2 rolled-back probe
transactions (6 capacity/idempotency scenarios, 2 consent scenarios, 1 RLS
impersonation set). No row persisted.

## 14. Outstanding community decisions

1. **Daily visitor capacity for each village** — a field and community decision.
   The platform will not guess one.
2. **Farmer/custodian onboarding** for Sitheri Hills and Raghunathapuram.
3. **Experience verification** for the six seeded experiences, as field officers
   inspect them.
4. **Knowledge consent** before any archive entry is published.
5. **Whether an unverified village may publish verified catalogue rows.**

## 15. Remaining blockers

1. Four-role browser journey — needs credentials and network.
2. Deployment — needs platform access.
3. Capacity values — needs the community conversation.
4. Migration `202612150001` — needs a deliberate apply.
5. Cron activation — needs deployment plus `CRON_SECRET`.

## 16. Recommended pilot execution plan

1. Apply the migration to a branch project first; run the six probes from §3 there.
2. Hold the field verification visit for Kalrayan Hills; record capacity, farmer
   onboarding and one verified experience.
3. Apply the migration and deploy; confirm `/api/health` and one manual sweep.
4. Run the four-role journey on the deployed environment and record it in the
   table in §11.
5. Repeat for Sitheri Hills and Raghunathapuram only after the first village is
   genuinely working end to end.
