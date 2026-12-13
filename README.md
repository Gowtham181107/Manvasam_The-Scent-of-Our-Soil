# MANVASAM (மண் வாசம்) — Phase 2 Ecosystem

**Let rural heritage grow, travel and live.**  
Tamil Nadu Heritage, Unified Livelihoods and Immersive Rural Tourism.

## Stack
- **Framework**: Next.js 16.5.1 (App Router, `cacheComponents`, `proxy.ts`) + TypeScript
- **Styling & UI**: Tailwind CSS v4 + reusable `shadcn/ui`-style components (`lucide-react`, `cva`)
- **Database & Auth**: Supabase PostgreSQL + Row Level Security (RLS) + `@supabase/ssr`
- **Multilingual**: Built-in `en` (English), `ta` (தமிழ்), and `hi` (हिन्दी) dictionaries with cookie + profile persistence

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure environment variables:
   Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only, never expose in `NEXT_PUBLIC_*`)
   - `NEXT_PUBLIC_APP_URL`
   - `CRON_SECRET` (server-only; authorises the expiry sweep)
   - `PAYMENT_PROVIDER` (`sandbox` by default), `PAYMENT_SANDBOX_SECRET`
     (server-only, ≥16 chars), `ENABLE_LIVE_PAYMENTS` (`false` by default)

3. Apply every migration in `supabase/migrations/`, in filename order, then the seeds:

   | Migration | What it establishes |
   |---|---|
   | `202612090001_phase1_foundation` | Roles, permissions, profiles, villages, audit |
   | `202612090002_phase2_portals` | Catalogue, bookings, payments, grievances |
   | `202612130001_remediation_security_rls` | RLS hardening and verification guards |
   | `202612140001_phase2_knowledge_consent_capacity` | Consent, knowledge entries, capacity holds |
   | `202612140002_phase2_farmer_blocks` | Host blocks and paused hosts in the capacity guard |
   | `202612140003_phase2_availability_privacy` | Stops custodian block reasons leaking publicly |
   | `202612140004_phase2_tourist_visibility` | Verification gate, curated custodian views |
   | `202612140005_phase2_capacity_hold_expiry` | Hold expiry window and sweep |
   | `202612140006_phase2_expiry_remediation` | Legacy backfill, sweep authorisation, one notice per expiry |
   | `202612140007_phase2_issued_itinerary` | Issued itinerary records |
   | `202612150001_pilot_capacity_hardening` | Capacity must be configured before confirmation, host integrity, booking idempotency, audited capacity and village verification |
   | `202612150002_function_grants` | Narrows `EXECUTE` on internal functions: admin RPCs to `authenticated`, capacity internals and the sweep to `service_role` |

   Then run `supabase/seed.sql` and `supabase/seed_phase2.sql`. They seed roles, permissions, the three preliminary pilot villages (Kalrayan Hills, Sitheri Hills, Raghunathapuram), the role grants, and pilot catalogue rows — all `pending_verification`, with no invented capacity or prices.

4. Verify & run:
   ```bash
   npm run typecheck
   npm run lint
   npm run build
   npm test          # compiles tests/ with tsc, then runs node --test
   npm run dev
   ```

## What is implemented

Four portals, every one of them wired to PostgreSQL through a server-only
repository and validated server actions. No screen is backed by a hardcoded array.

| Portal | Routes |
|---|---|
| Visitor | `/`, `/villages`, `/villages/[slug]`, `/villages/[slug]/book`, `/experiences`, `/knowledge`, `/bookings`, `/bookings/[reference]`, `/notifications`, `/credits` |
| Farmer / host | `/farmer`, `/farmer/requests`, `/farmer/knowledge`, `/farmer/experiences`, `/farmer/availability`, `/farmer/earnings` |
| Mitra | `/mitra`, `/mitra/assignments`, `/mitra/assignments/[reference]` |
| Administrator | `/admin`, `/admin/verifications`, `/admin/bookings`, `/admin/mitras`, `/admin/grievances`, `/admin/impact` |

Rules the database enforces, not the interface:

- **Consent before publication.** A knowledge entry at a public level cannot exist
  without a recorded consent agreement, and `sacred_excluded` knowledge can never
  be published.
- **Verification before visibility.** Only `verified` and active catalogue rows
  reach visitors; only an administrator can change a verification status.
- **Capacity.** Seats are reserved per night under a row lock, so concurrent
  requests cannot oversell. A host's own block, a paused host and their visitor
  limit are all honoured, and an unanswered request releases its seats after
  seven days.
- **Host authority.** Only the assigned farmer, or a Mitra with the farmer's
  recorded consent, can decide a request, and only along legal status transitions.
- **Financial integrity.** A visitor cannot set a price, an allocation or a
  settlement status; those columns are server-owned.
- **Scoping.** A Mitra sees only assigned visits; a custodian sees only their own
  bookings; anonymous callers never read custodian profiles or block reasons.

## Documentation

| Document | What it records |
|---|---|
| `docs/checkpoint-01.md` … `docs/checkpoint-06.md` | what was built, verified and deliberately not done, per phase |
| `docs/phase2-visual-system.md` | the design-system implementation |
| `docs/pilot-field-verification.md` | the field checklist for a village visit |
| `docs/deployment-runbook.md` | environment, migrations, deploy, health, cron, rollback |
| `docs/payment-architecture.md` | payment model, schema, state machines, provider contract |

## Design system and imagery

The visual layer follows `stitch_manvasam_eco_tourism_experience/manvasam_design_system.md`:
deep evergreen surfaces alternating with warm ivory editorial spreads, Playfair
Display headlines over Plus Jakarta Sans interface text, PT Mono for coordinates
and figures, 2px corners, hairline rules instead of card borders.

- **Tokens** live in `app/globals.css` (`:root` + `@theme inline`), including the
  named Stitch surfaces (`ivory-warm`, `emerald-canopy`, `terracotta-deep`,
  `gold-bright`, …).
- **Composition primitives** are in `components/shared/Editorial.tsx` (eyebrow,
  section heading, mono metric, ledger, index mark) and
  `components/shared/HeritageMotifs.tsx` (ridge divider, contour watermark, leaf
  line-art, seed glyph). All motifs are decorative abstractions, never a map.
- **Motion** is CSS only — `Reveal` (`components/motion/Reveal.tsx`) flips a
  `data-revealed` attribute from an IntersectionObserver; the transitions, canopy
  scale and mist drift are declared in `globals.css`. No animation library was
  added, and `prefers-reduced-motion` disables every one of them.
- **Photography** is real Tamil Nadu documentary work from Wikimedia Commons under
  CC BY / CC BY-SA / CC0, stored as sized WebP in `public/images/`, with author,
  licence and source recorded in `lib/media/imagery.ts` and listed at `/credits`.
  No image depicts a MANVASAM host or a verified property.

## Operational registers

The three staff portals share one register kit (`components/shared/Registry.tsx`):
a titled section, hairline rows, a labelled fact grid, an honest empty state and a
state chip. Rows are definition lists, so a value never loses its label on a phone.

- **Administration** carries a per-village registry, the verification queue, booking
  oversight, the Mitra roster, grievances, impact bars, and an accountability trail
  read from `audit_logs` — a table the database writes and the portal never does.
- **Mitra** reads as a field brief: visit facts, the itinerary as a slot timeline
  with a verified/pending marker per stop, then coordination and status panels.
- **Village pages** take an accent and a set of knowledge threads per village from
  `features/villages/village-identity.ts`. Threads are topics the archive is
  expected to cover, never published knowledge.

Server requests are bounded: `lib/supabase/fetch-timeout.ts` aborts a query after
6s (4s in middleware), so a database that is configured but unreachable degrades to
the empty state in seconds instead of hanging the render.

## Capacity safeguards

A village's `daily_visitor_capacity` is a field decision, never a default.

- A request can be recorded while capacity is unset — a visitor asking is
  harmless — but `assert_village_capacity_configured()` refuses any transition into
  `confirmed`, and `set_village_verification()` refuses `verified`, until an
  administrator records a number and the reason behind it.
- Capacity is set through `configure_village_capacity()`, which accepts positive
  integers only, requires a reason, and writes an audit row in the same transaction.
- Seats are still reserved per night under a `FOR UPDATE` lock on the village row.
- A named host profile that is missing or withdrawn now refuses the request instead
  of silently skipping the paused check and the visitor limit.
- Submissions carry an idempotency key, unique per tourist, so a retried submit
  returns the original request rather than creating a second one.

### Migration history

The live project records migrations under the versions generated when they were
first pushed (`20261213072856` …), not the repository filenames. Until the two are
reconciled, `supabase db push` treats every repository migration as unapplied:

```bash
supabase migration repair --status applied 202612090001 202612090002 202612130001 \
  202612140001 202612140002 202612140003 202612140004 202612140005 202612140006 \
  202612140007 202612150001 202612150002
```

## Payments

Tourist pays the full confirmed amount once, after the farmer approves. The farmer
is owed the total minus a disclosed platform fee, settled 50% on payment
verification and 50% on verified visit completion. Money is integer paise
throughout; the split is computed server-side and always sums exactly.

Only the **sandbox** provider is enabled. It has no connected accounts and reports
settlement as `unsupported` rather than pretending a farmer was paid, so payouts go
to a manual queue until a provider with beneficiary payouts is onboarded. Live
payments require `ENABLE_LIVE_PAYMENTS=true` and are not enabled.

See `docs/payment-architecture.md`.

## Scheduled maintenance

`GET|POST /api/maintenance/expiry` runs `release_expired_capacity_holds()`, which
cancels unanswered requests past `hold_expires_at`, releases their seats and
notifies the tourist. It is idempotent, so an overlapping or retried schedule
changes nothing.

It is authorised by `Authorization: Bearer $CRON_SECRET` — never by a user
session — and fails closed when the secret is unset. `vercel.json` schedules it
daily at 02:00 UTC; the schedule only exists once the project is deployed with
`CRON_SECRET` set. Until then the same sweep still runs inside every booking
attempt, so capacity self-heals for villages that are actively receiving requests.

## Payments

**Sandbox only.** No gateway is integrated, no payment record is written by the
booking flow, and the interface states this. Do not present it as live.
