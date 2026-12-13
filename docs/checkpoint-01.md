# MANVASAM — Checkpoint 1

**Date:** 13 December 2026
**Repository:** `kailesh-suresh/Manvasam_The-Scent-of-Our-Soil` @ `0d3a860`
**Database:** Supabase project `manvasam-phase2` (ref `lulzfsazkydnttdsptxu`, `ap-south-1`)

This checkpoint records what is built, what is verified, and what is deliberately
not done. It is the reference point for everything after it.

---

## 1. What exists

Four working portals over one Postgres schema. Every screen reads through a
server-only repository and writes through a validated server action; no screen is
backed by a hardcoded array.

| Portal | Routes |
|---|---|
| Visitor | `/`, `/villages/[slug]`, `/villages/[slug]/book`, `/bookings`, `/bookings/[reference]`, `/notifications` |
| Farmer / host | `/farmer`, `/farmer/requests`, `/farmer/knowledge`, `/farmer/experiences`, `/farmer/availability`, `/farmer/earnings` |
| Mitra | `/mitra`, `/mitra/assignments`, `/mitra/assignments/[reference]` |
| Administrator | `/admin`, `/admin/verifications`, `/admin/bookings`, `/admin/mitras`, `/admin/grievances`, `/admin/impact` |

### Domain code

```
features/
  admin/         verification queues, Mitra assignment, grievances, impact
  auth/          sign in, sign up, role-aware redirects
  bookings/      request, host decision, capacity, itinerary, financials
  farmers/       profile, experiences, stays, availability, earnings
  feedback/      visitor reviews and grievances
  knowledge/     consent-linked knowledge entries
  mitra/         assigned visits and coordination
  notifications/ in-app notification centre
  tourist/       village catalogue and booking options
  villages/      discovery and public village pages
lib/
  bookings/      status-machine, assignment-machine, capacity, earnings, itinerary
  rbac/          guards, permissions matrix, role resolution
  data/          uniform DataResult shape
```

## 2. Database

Ten migrations, applied in order to the project above:

| Migration | Purpose |
|---|---|
| `202612090001_phase1_foundation` | Roles, permissions, profiles, villages, audit |
| `202612090002_phase2_portals` | Catalogue, bookings, payments, grievances, reviews |
| `202612130001_remediation_security_rls` | RLS hardening, verification guards |
| `202612140001_phase2_knowledge_consent_capacity` | Consent, knowledge entries, capacity holds |
| `202612140002_phase2_farmer_blocks` | Host blocks and paused hosts in the capacity guard |
| `202612140003_phase2_availability_privacy` | Stops custodian block reasons leaking publicly |
| `202612140004_phase2_tourist_visibility` | Verification gate, curated custodian views |
| `202612140005_phase2_capacity_hold_expiry` | Hold expiry window and sweep |
| `202612140006_phase2_expiry_remediation` | Legacy backfill, sweep authorisation, one notice per expiry |
| `202612140007_phase2_issued_itinerary` | Issued itinerary records |

Result: **32 tables, 2 views, 76 policies, 24 functions, 33 triggers.**

Seeded: 6 roles, 21 permissions, 45 role grants, 3 pilot villages, 6 experiences,
3 stays, 3 meal offerings, 3 micro-circuits, 4 attractions, 1 payment policy.

## 3. Rules the database enforces

Not the interface — the schema:

- **Consent before publication.** A public knowledge entry cannot exist without a
  recorded consent agreement; `sacred_excluded` knowledge can never be published.
- **Verification before visibility.** Only `verified` and active catalogue rows
  reach visitors; only an administrator can change a verification status.
- **Capacity.** Seats are reserved per night under a row lock, so concurrent
  requests cannot oversell. Host blocks, paused hosts and per-host limits are
  honoured, and an unanswered request releases its seats after seven days.
- **Host authority.** Only the assigned farmer, or a Mitra with the farmer's
  recorded consent, can decide a request, and only along legal transitions.
- **Financial integrity.** A visitor cannot set a price, allocation or settlement
  status; those columns are server-owned.
- **Scoping.** A Mitra sees only assigned visits; a custodian only their own
  bookings; anonymous callers never read custodian profiles or block reasons.

## 4. Demo accounts

Pre-confirmed in `auth` — no email is ever sent, so free-tier mail limits are
irrelevant. All four share one demo password, set at creation and not stored in
this repository.

| Email | Role |
|---|---|
| `admin@manvasam.demo` | field_admin |
| `farmer@manvasam.demo` | farmer — Kalrayan Hills, verified, accepting, 6 visitors/session |
| `mitra@manvasam.demo` | mitra — verified, active, Tamil + English |
| `tourist@manvasam.demo` | tourist |

The farmer profile is named "Demo Hill Farm (sample data)" and its 6-visitor limit
is sample data, not a field-verified figure.

## 5. Verification evidence

- `tsc --noEmit`, `eslint`, `next build` — clean
- `npm test` — 28 unit tests
- PostgreSQL integration suites — **278 checks**, including a 37-check end-to-end
  run that walks one visit through all four roles
- Object counts on the live project match the repository exactly

## 6. Design

The MANVASAM design system from `stitch_manvasam_eco_tourism_experience/` is
applied: emerald and handloom-ivory surfaces, Playfair Display headlines, Plus
Jakarta Sans interface text, PT Mono labels, architectural 2–4px corners, and
hairline rules instead of card borders.

Applied to: tokens, fonts, hero, village discovery cards, portal shell, farmer
portal.

## 7. Deliberately not done

- **No browser session has happened.** Everything above is database- and
  type-level verification. No human has clicked through the product.
- **Payments are sandbox only.** No gateway is integrated, no payment row is
  written by the booking flow, and the interface says so.
- **Mitra and admin portals** still use the pre-design-system card layout.
- **Village destination page** still uses the card layout.
- **Expiry sweep** runs on booking attempts for a village or when called; there is
  no scheduler.
- **No SMS, email or WhatsApp delivery.** Notifications are in-app only.

## 8. Running locally

```bash
npm install
npm run dev
```

`.env.local` needs `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY` and `NEXT_PUBLIC_APP_URL`. Keys live in the Supabase
dashboard and are never committed.

The public catalogue is empty until an administrator verifies offerings — sign in
as `admin@manvasam.demo` and use `/admin/verifications`.

## 9. Next

1. First browser session: verify a stay and an experience, then walk the journey.
2. Admin portal in the editorial layout.
3. Mitra portal in the editorial layout.
4. Village destination page as a full-bleed spread.
5. Stop tracking `.patch` files in the repository.
