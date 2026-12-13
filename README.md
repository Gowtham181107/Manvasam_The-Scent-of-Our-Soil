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
| Visitor | `/`, `/villages/[slug]`, `/villages/[slug]/book`, `/bookings`, `/bookings/[reference]`, `/notifications` |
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

## Payments

**Sandbox only.** No gateway is integrated, no payment record is written by the
booking flow, and the interface states this. Do not present it as live.
