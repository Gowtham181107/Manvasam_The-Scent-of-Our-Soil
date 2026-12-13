# MANVASAM — Checkpoint 6

**Date:** 13 December 2026
**Commit reviewed:** `4648ec3` (checkpoint 5)
**Classification:** **B. DATABASE SECURED — DEPLOYMENT PENDING**

C is not available: nothing is deployed. D is not available: no authenticated
journey has run and no community has been visited.

---

## 1. Executive summary

The live database was audited object by object rather than trusted from the
repository. Every schema effect the twelve migrations claim to create is present:
**53 of 53 signature objects, 0 missing**. The privilege fix from checkpoint 5 is
applied and behaves exactly as intended — anonymous and tourist callers are
refused, the field administrator path and the service-role sweep still work.

The migration-history mismatch is now **fully mapped**: ten legacy versions
correspond one-to-one, by name, to the first ten repository files, and the two
2026-12-15 migrations were applied by hand. The mapping is proven, but the repair
itself is a write to `supabase_migrations` and needs your authorisation; it has not
been executed.

What remains is not engineering: a deployment, four authenticated sessions, and
the community visit.

## 2. Migration reconciliation

Repository files, live history rows, and proof that each migration's effects exist
in the live schema.

| Repository migration | Live version | Actual state | Recommended action |
|---|---|---|---|
| `202612090001_phase1_foundation` | `20261213072856` (`phase1_foundation`) | applied — 10 tables present | record repo version |
| `202612090002_phase2_portals` | `20261213072938` (`phase2_portals`) | applied — 18 tables present | record repo version |
| `202612130001_remediation_security_rls` | `20261213072955` (`remediation_security_rls`) | applied — 5 guard functions + policy set present | record repo version |
| `202612140001_phase2_knowledge_consent_capacity` | `20261213073427` | applied — 3 tables, 2 consent constraints | record repo version |
| `202612140002_phase2_farmer_blocks` | `20261213073439` | applied — `reserve_booking_capacity`, `village_capacity_snapshot` | record repo version |
| `202612140003_phase2_availability_privacy` | `20261213073445` | applied — `availability_owner_read` policy | record repo version |
| `202612140004_phase2_tourist_visibility` | `20261213073452` | applied — `village_custodian_public`, `village_host_public` | record repo version |
| `202612140005_phase2_capacity_hold_expiry` | `20261213073501` | applied — `hold_expires_at`, `release_expired_capacity_holds` | record repo version |
| `202612140006_phase2_expiry_remediation` | `20261213073508` | applied — `notifications_booking_expired_once`, expiry-aware notify | record repo version |
| `202612140007_phase2_issued_itinerary` | `20261213073514` | applied — `booking_itinerary_items` | record repo version |
| `202612150001_pilot_capacity_hardening` | **absent** | applied by hand — `idempotency_key`, unique index, 3 functions | record repo version |
| `202612150002_function_grants` | **absent** | applied by hand — grants verified live | record repo version |

Mapping is by the `name` column, which matches each file's suffix exactly. No row is
ambiguous; nothing is missing from the schema.

**Root cause of the mismatch.** The repository filenames carry a 12-digit version
(`202612090001`); the live history rows carry a 14-digit one (`20261213072856`).
`supabase` compares the version string, not the name, so every repository file
looks unapplied even though a migration with an identical name was applied. A unit
test now pins the filename contract so this cannot drift silently again.

**Repair, once authorised** — the sanctioned tool adds the repository versions as
applied, leaving the ten legacy rows untouched:

```bash
supabase migration repair --status applied 202612090001 202612090002 202612130001 \
  202612140001 202612140002 202612140003 202612140004 202612140005 202612140006 \
  202612140007 202612150001 202612150002
```

If the CLI is unavailable (the account lacks platform privileges), the equivalent
is an `INSERT` into `supabase_migrations.schema_migrations` for those twelve
versions. Not executed: it writes to migration history, which needs your decision.

## 3. Function privilege changes — verified live

`202612150002` is applied. Measured on the live database this round:

| Caller | Function | Result |
|---|---|---|
| `anon` | `reserve_booking_capacity` | **DENIED** — permission denied for function |
| `anon` | `configure_village_capacity` | **DENIED** — permission denied for function |
| signed-in tourist | `configure_village_capacity` | **DENIED** — `MANVASAM_FORBIDDEN` |
| field administrator | `configure_village_capacity` | **PERMITTED** |
| `service_role` | `release_expired_capacity_holds` | **PERMITTED** (sweep ran) |

Grants as configured: admin RPCs → `authenticated` + `service_role`; capacity
internals and the sweep → `service_role` only. All five functions are owned by
`postgres` and all `SECURITY DEFINER` functions in the schema set `search_path`
(0 without).

## 4. Security and RLS audit

| Check | Result |
|---|---|
| RLS coverage | 32 of 32 tables |
| Policies | 76 — SELECT 32, INSERT 13, UPDATE 13, DELETE 1, ALL 17 |
| Policy roles | `public`, `authenticated`, `anon,authenticated` — no policy grants more than intended |
| `SECURITY DEFINER` owners | `postgres` only |
| `search_path` | set on every definer function |
| Table grantees | `anon` holds table-level `GRANT`s (Supabase default); **RLS is the gate**, measured as 0 rows for a tourist on `farmer_profiles`, `bookings`, `audit_logs` |
| Audit trail | live — 4 rows (`user.registered` on `user_profiles`) from account provisioning |
| Cross-farmer / cross-Mitra isolation | unchanged since checkpoint 3, re-measured then: 0 rows |
| Financial columns | client writes still refused by the host-decision guard |

## 5. Live database state

| Item | Value |
|---|---|
| Tables / views / functions / policies | 32 / 2 / 27 / 76 |
| Bookings | 0 |
| Capacity holds | 0 |
| Orphaned holds | 0 |
| Expired but unresolved requests | 0 |
| Consent agreements | 0 |
| Knowledge entries | 0 |
| Villages with a configured capacity | 0 of 3 |
| Audit rows | 4 |

Signature-object verification: **53 present, 0 missing** across all twelve
migrations (tables, views, functions, policies, indexes, booking columns).

## 6. Deployment status

**Not deployed.** No deployment access exists in this environment; nothing was
attempted or simulated. The repeatable procedure is in
`docs/deployment-runbook.md`.

## 7. Health endpoint

Last observed from a locally served build with the project configured but
unreachable from this sandbox:
`{"supabaseConfigured":true,"databaseReachable":false}` — correct for a blocked
network path. Not re-run this checkpoint; it will be meaningful only once deployed.

## 8. Scheduled maintenance

Endpoint and authorisation unchanged and unit tested (401 without the bearer
token, 503 when the secret is unset). The sweep itself is proven idempotent on
live data (checkpoint 5: 1 release then 0, one notification). **No schedule is
active** — nothing is deployed, so `vercel.json` is a declaration, not a fact.

## 9. Four-role browser results — NOT EXECUTED

| Role | Action | Expected | Actual | Result |
|---|---|---|---|---|
| Tourist | sign in, book, retry, cancel | one booking | not attempted | **NOT EXECUTED** |
| Farmer | accept / reject | decision recorded | not attempted | **NOT EXECUTED** |
| Mitra | field brief, cross-assignment denial | own assignments only | not attempted | **NOT EXECUTED** |
| Administrator | configure capacity, verify village, audit | audited change | not attempted | **NOT EXECUTED** |

Blockers unchanged: the demo accounts' password is not in the repository, and
`lulzfsazkydnttdsptxu.supabase.co` is not on this sandbox's egress allowlist.
Anonymous HTTP and database-level impersonation are **not** substitutes, so none of
these is marked passed.

## 10. Test results

```
npm run typecheck   clean
npm run lint        0 problems
npm test            62/62
npm run build       31 routes
```

Distinction: the 62 tests are **unit tests** (pure logic — capacity policy,
idempotency decisions, maintenance authorisation, booking state machines). The
privilege, capacity and sweep results above are **live database** tests, run in
rolled-back transactions. Nothing here is a deployed-environment test.

## 11. Outstanding product decisions

1. **Cross-village publication.** Measured this round: a signed-in tourist sees
   3 stays and 3 food offerings, all three stays in `pending_verification`
   villages; 0 experiences, 0 knowledge. Recommendation unchanged: keep row-level
   verification authoritative for catalogue rows, show the village's own pending
   state on the card, and hold *booking confirmation* until the village is at least
   `under_review`. The confirmation gate already exists (`assert_village_capacity_configured`);
   extending it to village readiness is a one-line policy change — but it is a
   product decision, so nothing was changed.
2. **Approved capacity per village** — community decision, none invented.
3. **Farmer onboarding** for Sitheri Hills and Raghunathapuram.
4. **Experience verification** for the six seeded experiences.
5. **Consent** before any archive entry is published.

## 12. Remaining blockers

1. Migration-history repair — needs your authorisation (writes to history).
2. Deployment access — blocks §6, §7, §8 and §9.
3. Demo credentials + network route — blocks §9.
4. Community visits — block any classification beyond B.

## 13. Recommended next milestone

Deploy to a staging URL, set `CRON_SECRET`, confirm `/api/health` reports
`databaseReachable: true`, run one authorised sweep, then execute the four
authenticated journeys and record them in §9. That is the whole of
classification C — nothing else stands in the way.
