# MANVASAM (மண் வாசம்) — Phase 2 Ecosystem

**Let rural heritage grow, travel and live.**  
Tamil Nadu Heritage, Unified Livelihoods and Immersive Rural Tourism.

## Stack

- **Framework**: Next.js 16.5.1 (App Router, `cacheComponents`, `proxy.ts`) + TypeScript
- **Styling & UI**: Tailwind CSS v4 + reusable `shadcn/ui`-style components (`lucide-react`, `cva`)
- **Database & Auth**: Supabase PostgreSQL + Row Level Security (RLS) + `@supabase/ssr`
- **Multilingual**: Built-in `en` (English), `ta` (தமிழ்), and `hi` (हिन्दी) dictionaries with cookie + profile persistence
- **AI Integration**: Google Gemini API for personalized rural travel itinerary generation
- **Voice Interaction**: Browser-native Speech Recognition and Speech Synthesis for multilingual voice input and output

---

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/kailesh-suresh/Manvasam_The-Scent-of-Our-Soil.git
cd Manvasam_The-Scent-of-Our-Soil
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env.local` and configure the required values.

```bash
cp .env.example .env.local
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env.local
```

Configure the following environment variables:

| Variable | Purpose | Exposure |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Public |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anonymous/publishable key | Public |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase server-side privileged key | Server-only |
| `NEXT_PUBLIC_APP_URL` | Application base URL | Public |
| `CRON_SECRET` | Authorizes the scheduled expiry sweep | Server-only |
| `PAYMENT_PROVIDER` | Payment provider selection (`sandbox` by default) | Server-side |
| `PAYMENT_SANDBOX_SECRET` | Sandbox payment signing secret | Server-only |
| `ENABLE_LIVE_PAYMENTS` | Enables live payment functionality when supported | Server-side |
| `GEMINI_API_KEY` | Google Gemini API key for AI itinerary generation | Server-only |
| `GEMINI_MODEL` | Gemini model ID used by the AI travel companion | Server-side |

**Important security rules:**

- Never commit `.env.local` or any file containing real credentials.
- Never expose `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `CRON_SECRET`, or `PAYMENT_SANDBOX_SECRET` through a `NEXT_PUBLIC_` variable.
- Never share API keys in screenshots, source code, GitHub commits, or public documentation.
- Use your own valid credentials when configuring a local development environment.

The AI Travel Companion requires a working Gemini API key and a supported model ID.

### 4. Configure Supabase

Apply every migration in `supabase/migrations/` in filename order, then execute the seed files.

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

After applying migrations, execute:

```bash
supabase db seed
```

The repository also documents the seed files:

- `supabase/seed.sql`
- `supabase/seed_phase2.sql`

They seed roles, permissions, the three preliminary pilot villages (Kalrayan Hills, Sitheri Hills, Raghunathapuram), role grants, and pilot catalogue rows.

All preliminary pilot catalogue rows are `pending_verification`, with no invented capacity or prices.

**Existing database warning:** The migration-repair procedure documented under Migration History is intended for reconciling the specific existing project database. Do not blindly mark migrations as applied on a fresh or different Supabase database.

### 5. Verify and run

Run the project checks:

```bash
npm run typecheck
npm run lint
npm run build
npm test
```

Start the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

AI Travel Companion:

```text
http://localhost:3000/travel-planner
```

---

## What Is Implemented

Four portals, every one of them wired to PostgreSQL through a server-only repository and validated server actions. No screen is backed by a hardcoded array.

| Portal | Routes |
|---|---|
| Visitor | `/`, `/villages`, `/villages/[slug]`, `/villages/[slug]/book`, `/experiences`, `/knowledge`, `/bookings`, `/bookings/[reference]`, `/notifications`, `/credits`, `/travel-planner` |
| Farmer / Host | `/farmer`, `/farmer/requests`, `/farmer/knowledge`, `/farmer/experiences`, `/farmer/availability`, `/farmer/earnings` |
| Mitra | `/mitra`, `/mitra/assignments`, `/mitra/assignments/[reference]` |
| Administrator | `/admin`, `/admin/verifications`, `/admin/bookings`, `/admin/mitras`, `/admin/grievances`, `/admin/impact` |

### Database-Enforced Rules

Rules the database enforces, not just the interface:

- **Consent before publication.** A knowledge entry at a public level cannot exist without a recorded consent agreement, and `sacred_excluded` knowledge can never be published.
- **Verification before visibility.** Only `verified` and active catalogue rows reach visitors; only an administrator can change a verification status.
- **Capacity.** Seats are reserved per night under a row lock, so concurrent requests cannot oversell. A host's own block, a paused host and their visitor limit are all honoured, and an unanswered request releases its seats after seven days.
- **Host authority.** Only the assigned farmer, or a Mitra with the farmer's recorded consent, can decide a request, and only along legal status transitions.
- **Financial integrity.** A visitor cannot set a price, an allocation or a settlement status; those columns are server-owned.
- **Scoping.** A Mitra sees only assigned visits; a custodian sees only their own bookings; anonymous callers never read custodian profiles or block reasons.

---

## AI Travel Companion and Multilingual Voice Assistant

MANVASAM includes an AI-powered rural travel companion that helps visitors discover and plan personalized rural tourism experiences.

**Route:** `/travel-planner`

### AI-Powered Travel Planning

The AI Travel Companion uses Google Gemini to generate personalized travel itineraries based on traveller preferences.

Visitors can provide:

- Travel budget
- Trip duration
- Number of travellers
- Travel date
- Interests and preferred experiences
- Additional travel preferences

The system uses relevant village and experience information retrieved from Supabase to ground itinerary recommendations in the available platform catalogue.

**Data integrity principles:**

- Recommendations are filtered against trusted database records.
- Only published and verified catalogue information is eligible for recommendations.
- Database information, rather than generated model output, determines the displayed identity and details of recommended catalogue entries.
- The AI does not independently establish real-time availability, confirm bookings, or invent verified prices.
- Generated itineraries are recommendations, not confirmed reservations.

### Multilingual Voice Assistant

The travel companion includes browser-based voice interaction.

Supported languages:

| Language | Recognition locale |
|---|---|
| Tamil | `ta-IN` |
| English | `en-IN` |
| Hindi | `hi-IN` |

Voice capabilities:

- Voice input through browser speech recognition.
- Speech-to-text conversion for travel requests.
- Read-aloud responses through browser speech synthesis.
- Language selection for supported voice interactions.
- Typed input fallback when speech recognition is unavailable.

**Browser requirements:**

- Microphone permission must be granted.
- Speech recognition support depends on the browser and operating system.
- Voice availability and accuracy can vary by language and device.
- Typed input remains available as a fallback.

### AI Configuration

The AI Travel Companion requires:

```env
GEMINI_API_KEY=
GEMINI_MODEL=
```

These variables must remain server-side and must not be committed to Git.

---

## Documentation

| Document | What it records |
|---|---|
| `docs/checkpoint-01.md` … `docs/checkpoint-06.md` | What was built, verified and deliberately not done, per phase |
| `docs/phase2-visual-system.md` | The design-system implementation |
| `docs/pilot-field-verification.md` | The field checklist for a village visit |
| `docs/deployment-runbook.md` | Environment, migrations, deploy, health, cron, rollback |
| `docs/payment-architecture.md` | Payment model, schema, state machines, provider contract |

---

## Design System and Imagery

The visual layer follows `stitch_manvasam_eco_tourism_experience/manvasam_design_system.md`: deep evergreen surfaces alternating with warm ivory editorial spreads, Playfair Display headlines over Plus Jakarta Sans interface text, PT Mono for coordinates and figures, 2px corners, hairline rules instead of card borders.

- **Tokens** live in `app/globals.css` (`:root` + `@theme inline`), including the named Stitch surfaces (`ivory-warm`, `emerald-canopy`, `terracotta-deep`, `gold-bright`, …).
- **Composition primitives** are in `components/shared/Editorial.tsx` (eyebrow, section heading, mono metric, ledger, index mark) and `components/shared/HeritageMotifs.tsx` (ridge divider, contour watermark, leaf line-art, seed glyph). All motifs are decorative abstractions, never a map.
- **Motion** is CSS only — `Reveal` (`components/motion/Reveal.tsx`) flips a `data-revealed` attribute from an IntersectionObserver; the transitions, canopy scale and mist drift are declared in `globals.css`. No animation library was added, and `prefers-reduced-motion` disables every one of them.
- **Photography** is real Tamil Nadu documentary work from Wikimedia Commons under CC BY / CC BY-SA / CC0, stored as sized WebP in `public/images/`, with author, licence and source recorded in `lib/media/imagery.ts` and listed at `/credits`. No image depicts a MANVASAM host or a verified property.

---

## Operational Registers

The three staff portals share one register kit (`components/shared/Registry.tsx`): a titled section, hairline rows, a labelled fact grid, an honest empty state and a state chip. Rows are definition lists, so a value never loses its label on a phone.

- **Administration** carries a per-village registry, the verification queue, booking oversight, the Mitra roster, grievances, impact bars, and an accountability trail read from `audit_logs` — a table the database writes and the portal never does.
- **Mitra** reads as a field brief: visit facts, the itinerary as a slot timeline with a verified/pending marker per stop, then coordination and status panels.
- **Village pages** take an accent and a set of knowledge threads per village from `features/villages/village-identity.ts`. Threads are topics the archive is expected to cover, never published knowledge.

Server requests are bounded: `lib/supabase/fetch-timeout.ts` aborts a query after 6s (4s in middleware), so a database that is configured but unreachable degrades to the empty state in seconds instead of hanging the render.

---

## Capacity Safeguards

A village's `daily_visitor_capacity` is a field decision, never a default.

- A request can be recorded while capacity is unset — a visitor asking is harmless — but `assert_village_capacity_configured()` refuses any transition into `confirmed`, and `set_village_verification()` refuses `verified`, until an administrator records a number and the reason behind it.
- Capacity is set through `configure_village_capacity()`, which accepts positive integers only, requires a reason, and writes an audit row in the same transaction.
- Seats are still reserved per night under a `FOR UPDATE` lock on the village row.
- A named host profile that is missing or withdrawn now refuses the request instead of silently skipping the paused check and the visitor limit.
- Submissions carry an idempotency key, unique per tourist, so a retried submit returns the original request rather than creating a second one.

### Migration History

The live project records migrations under the versions generated when they were first pushed (`20261213072856` …), not the repository filenames. Until the two are reconciled, `supabase db push` treats every repository migration as unapplied.

For the specific existing database described by this repository, the documented reconciliation command is:

```bash
supabase migration repair --status applied 202612090001 202612090002 202612130001 \
  202612140001 202612140002 202612140003 202612140004 202612140005 202612140006 \
  202612140007 202612150001 202612150002
```

Do not execute this command against a fresh database without first checking its migration history. For a fresh database, apply the migrations normally in filename order.

---

## Payments

### Current Payment Status

**Sandbox only.**

- No live payment gateway is integrated.
- No payment record is written by the booking flow.
- The interface explicitly communicates that payments are not live.
- Sandbox settlement is reported as `unsupported` rather than pretending a farmer was paid.
- Payouts remain in a manual queue until a provider with beneficiary payouts is onboarded.
- Live payments require `ENABLE_LIVE_PAYMENTS=true` and are not enabled.

### Payment Architecture

The intended payment model:

- Tourist pays the full confirmed amount once, after the farmer approves.
- The farmer is owed the total minus a disclosed platform fee.
- Settlement is planned as 50% on payment verification and 50% on verified visit completion.
- Money is represented as integer paise throughout.
- The split is computed server-side and always sums exactly.

See `docs/payment-architecture.md`.

**Do not present sandbox payment functionality as live payment processing.**

---

## Scheduled Maintenance

`GET|POST /api/maintenance/expiry` runs `release_expired_capacity_holds()`, which cancels unanswered requests past `hold_expires_at`, releases their seats and notifies the tourist.

It is idempotent, so an overlapping or retried schedule changes nothing.

It is authorised by:

```text
Authorization: Bearer $CRON_SECRET
```

Never by a user session. It fails closed when the secret is unset.

`vercel.json` schedules it daily at 02:00 UTC; the schedule only exists once the project is deployed with `CRON_SECRET` set.

Until then the same sweep still runs inside every booking attempt, so capacity self-heals for villages that are actively receiving requests.

---

## Security Notes

- Keep all server-side credentials outside source control.
- Supabase Row Level Security is used to restrict access to protected data.
- Service-role credentials must never be exposed to client-side code.
- Gemini API requests must be performed server-side.
- User-generated input and AI-generated output should be validated before use.
- AI-generated recommendations must not be treated as verified booking or availability information.
- Do not commit `.env.local`, private keys, access tokens or production secrets.

---

## Development Guidelines

Before submitting changes:

```bash
npm run typecheck
npm run lint
npm run build
npm test
```

Ensure:

- Environment variables are configured locally.
- No secrets are committed.
- Supabase migrations are applied to the intended database.
- Database access follows the project's RLS policies.
- New features are tested on both desktop and mobile layouts.
- Voice functionality is tested in a browser that supports the required speech APIs.
- AI recommendations are checked against the actual database catalogue.

---

**MANVASAM — Preserving heritage. Empowering communities. Connecting travellers.**
**Sandbox only.** No gateway is integrated, no payment record is written by the
booking flow, and the interface states this. Do not present it as live.
