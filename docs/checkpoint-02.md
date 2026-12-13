# MANVASAM — Checkpoint 2

**Date:** 13 December 2026
**Repository:** `kailesh-suresh/Manvasam_The-Scent-of-Our-Soil`
**Baseline:** `815e4d1` (checkpoint 1 plus the Phase-2 visitor experience)

This checkpoint covers operational validation, the administrator and Mitra
workspaces, the village destination experience, and engineering cleanup. It records
what was actually run, what was not, and why.

---

## 1. Operational validation — what was and was not possible

The live Supabase project (`manvasam-phase2`, `ap-south-1`) was inspected through
the Supabase tooling, and the application was built and served against it.

**Verified**

| Check | Result |
|---|---|
| Schema shape on the live project | 32 tables, 2 views, 76 policies, 24 functions, 33 triggers |
| Row Level Security | enabled on **32 of 32** tables; 0 without RLS |
| Consent constraints | 23 constraints on knowledge/consent objects |
| Capacity functions | 5 (`reserve`, `hold`, capacity guards) |
| Catalogue state | 3 villages `pending_verification`, 6 experiences unverified, 3 stays verified, 0 knowledge entries, 0 bookings |
| Route protection | `/admin`, `/admin/verifications`, `/admin/impact`, `/farmer`, `/mitra`, `/bookings`, `/notifications`, `/villages/[slug]/book` all answer `307` → `/login?redirectTo=…&reason=auth_required` |
| Public routes | `/`, `/villages`, `/villages/[slug]` ×3, `/experiences`, `/knowledge`, `/credits`, `/login`, `/register` all `200`; unknown slug `404` |
| Health endpoint | `/api/health` → `{"supabaseConfigured":true,"databaseReachable":false}` |

**Blocked, with the exact reason**

1. **No signed-in browser journey.** The demo accounts in checkpoint 1 share a
   password that is deliberately not stored in the repository, so nobody — human or
   agent — can authenticate from this environment without being given it.
2. **No egress to the database from the build sandbox.** `lulzfsazkydnttdsptxu.
   supabase.co` is not on the sandbox allowlist (`network:host` → `not_allowlisted`).
   The application therefore rendered its documented fallback baseline, and the
   health endpoint reported `databaseReachable:false`. Every page above was rendered
   against that fallback, not against live rows.

So: route-level RBAC and the schema/RLS state are verified; the four-role booking
journey is **not**. It needs a machine with the demo password and network access to
the project.

## 2. Finding: unbounded degradation

With Supabase configured but unreachable, `/villages` took **56.3 seconds** to
render, because each of its six queries waited on the socket default. Fixed by
`lib/supabase/fetch-timeout.ts`: the server and proxy clients now abort a request
after 6s (4s in middleware), so a dead database degrades to the empty state in
seconds. Verified by unit test against a stalled server: aborts at exactly the
configured timeout.

## 3. Administrator workspace

All six routes now share one operational register: `components/shared/Registry.tsx`
(`RegistrySection`, `RegistryList`, `RegistryRow`, `EmptyState`, `StateChip`). Rows
are a definition list, so every value keeps its label on a phone instead of
collapsing into unlabelled numbers.

- `/admin` — platform totals, per-village registry, pending queue, and a new
  **accountability trail** read from `audit_logs` (`listRecentAuditEvents`), which
  the database writes and the portal never does.
- `/admin/verifications` — the queue with the decision form attached to each row.
- `/admin/bookings` — every booking with its status chip and the Mitra assignment
  and itinerary actions.
- `/admin/mitras` — Mitra roster with village, languages and active load.
- `/admin/grievances` — open/closed counts, severity, resolution notes and the
  update form.
- `/admin/impact` — per-village bars (from checkpoint 1), now on shared nav.

Navigation is one `AdminNav` component instead of five copies.

## 4. Mitra workspace

- `/mitra/assignments` — counts strip plus a register of assignments: reference,
  dates, visitors, language support, meeting point, status.
- `/mitra/assignments/[reference]` — a field brief rather than a form page: visit
  facts (dates, visitors, meeting point), the itinerary as a slot timeline with a
  verified/pending marker per stop, then the status and coordination panels and a
  ledger of language, transport and instructions.

Assignment scoping is unchanged: a Mitra still only reads their own assignments
through `getMitraAssignment(mitraProfileId, reference)`.

## 5. Village destination experience

`features/villages/village-identity.ts` gives each pilot village its own accent,
emphasis line and knowledge threads inside one template:

| Village | Accent | Threads |
|---|---|---|
| Kalrayan Hills | emerald | indigenous hill farming · community seed stewardship · forest-edge ecology |
| Sitheri Hills | gold | minor millet biodiversity · traditional grain processing · forest-living customs |
| Raghunathapuram | terracotta | heritage rice landraces · Poongkar crop-cycle learning · Ariyaan diversity interpretation |

Threads are *topics the archive is expected to cover* — not published knowledge.
No custodian, price, date or claim is asserted; a test enforces that. The village
page also gained food and nearby-attraction sections, both with honest empty states
when the database has nothing verified.

## 6. Engineering cleanup

- `lib/supabase/fetch-timeout.ts` (new) — bounded requests.
- Removed dead `EmberWash` motif.
- Removed duplicated portal navigation (5 copies → `AdminNav`, `MitraNav`).
- Removed unused imports flagged by lint.
- `npm test` now passes a glob to `node --test`; Node 21+ no longer searches a bare
  directory argument (this was still failing on the owner's machine).
- No new runtime dependency. No migration. No change to RLS, policies or consent.

## 7. Verification

```
npm run typecheck   clean
npm run lint        0 problems
npm run build       30 routes
npm test            37/37 (28 existing + 6 identity + 3 bounded-fetch)
```

## 8. Still open

1. **First signed-in browser session** — the one thing checkpoint 1 and this
   checkpoint both list as not done. Needs the demo password and network access.
2. **Expiry sweep** still runs on demand, not on a schedule.
3. **No SMS/email/WhatsApp**; notifications are in-app only.
4. **Payments remain sandbox only**, as stated in the interface.
