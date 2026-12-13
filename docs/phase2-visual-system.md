# Phase 2 — Immersive visitor experience and editorial design system

This note records what was inspected, what changed, how it was verified and what is
still open. It is written to be checked against the repository, not taken on trust.

## 1. Repository audit (before any change)

Stack found: Next.js 16.5.1 App Router + TypeScript, Tailwind 4.3.3 (turbopack
loader), Supabase (`@supabase/ssr`, RLS), en/ta/hi dictionaries, `node --test`
suite compiled through `tsconfig.test.json`.

Existing routes at audit time: `/`, `/villages/[slug]`, `/villages/[slug]/book`,
`/bookings`, `/bookings/[reference]`, `/notifications`, six `/farmer/*`, three
`/mitra/*`, six `/admin/*`, `/login`, `/register`, two API routes.

What was already correct and was deliberately left alone:

- Every screen reads PostgreSQL through a `server-only` repository in
  `features/<domain>/repository.ts`; no screen was backed by a hardcoded array.
- Consent, verification, capacity, host authority and settlement rules are enforced
  in SQL (migrations `202612140001`–`202612140007`), not in the UI.
- `requirePortalRole` guards every portal route; RLS scopes Mitra, custodian and
  tourist reads.
- Payments are sandbox-only and the interface says so.

What was missing or weak (the actual work):

| Gap | Evidence at audit time |
|---|---|
| No photography anywhere | `public/` held only the five default Next.js SVGs |
| Generic card-grid composition | `TouristHomeView.tsx` was navbar → cards → cards |
| No village discovery index | only `/villages/[slug]`, no `/villages` |
| No experience marketplace | experiences only listed inside one village page |
| No public knowledge archive | knowledge was custodian-only |
| No motion, no editorial primitives | no motion layer, no shared section/ledger components |
| Loading states were plain text | `fallback={<div>Loading…</div>}` on every route |
| Design tokens partly unused | `text-ivory-warm` and friends were referenced but never declared in `@theme` |

## 2. Stitch references discovered and where each one lands

| Stitch design | Implemented as |
|---|---|
| `manvasam_design_system.md` | `app/globals.css` tokens, type scale, motion, shapes |
| `manvasam_tourist_portal_desktop` | `/` — hero, pilot index, three-pilot editorial, micro-circuit, portal directory |
| `manvasam_tourist_portal_mobile` | `/` at 390px — same hierarchy, single column |
| `manvasam_pilot_villages_micro_circuits` | `/villages` (three chapters) + `CircuitTimeline` (four stages) |
| `manvasam_kalrayan_hills_destination`, `…sitheri…`, `…raghunathapuram…` | `/villages/[slug]` — one template, per-village imagery and content |
| `manvasam_farmer_host_portal` | `/farmer/*` — evergreen identity banner + ivory workspace |
| `manvasam_manvasam_mitra_portal` | `/mitra/*` — same shell, Mitra copy |
| `manvasam_administration_portal` | `/admin/*` — same shell, plus impact bars |
| `manvasam_3_hero_composition_studies` | composition 01 (emerald canopy) used for the hero |
| `manvasam_village_immersion_mobile` | village detail at 390px |

## 3. What changed

**Design system** — `app/globals.css`: the Stitch token sheet in full (surfaces,
forest scale, accents, radii), the `label-sm`/`metric` type treatments, scrims,
paper grain, image frames, `.field`, focus rings that switch to gold on evergreen
surfaces, and one reduced-motion block that disables every animation.

**Primitives** — `components/shared/Editorial.tsx` (Eyebrow, SectionHeading,
Metric, Ledger, IndexMark), `HeritageMotifs.tsx` (ridge divider, contour
watermark, leaf line-art, seed glyph), `EditorialImage.tsx` (figure with caption
and licence), `CircuitTimeline.tsx`, `ImpactBars.tsx`, `PageSkeleton.tsx`,
`AuthShell.tsx`, `motion/Reveal.tsx`. The `ui/` primitives (card, input, badge,
alert, button) were re-cut to 2px corners and hairline borders; their APIs are
unchanged, so every existing screen inherits the new treatment.

**Shell** — `Navbar` (evergreen, gold rule, tracked wordmark, language pill, native
`<details>` portal disclosure, mobile drawer), `Footer` (four columns, contour
watermark, photo-credit link), `AppChrome` (skip-to-content link), `PortalShell`
(role identity banner), `PortalNav` (editorial tabs with `aria-current`).

**Visitor routes added** — `/villages`, `/experiences`, `/knowledge`, `/credits`.

**Data access added** — two read functions, both mirroring the existing visibility
rules: `listPublishedExperiences()` in `features/tourist/repository.ts` and
`listPublishedKnowledge()` in `features/knowledge/repository.ts`. No schema change,
no migration, no new dependency.

**Photography** — twelve sized WebP files in `public/images/`, all Tamil Nadu
documentary work from Wikimedia Commons, credited in `lib/media/imagery.ts` and at
`/credits`. One candidate (a coconut grove) was dropped because its author asks to
be contacted before commercial use.

## 4. Verification

Run in one session on the delivered tree:

```
npm run typecheck   # clean
npm run lint        # 0 problems
npm run build       # 30 routes built
npm test            # 28/28 passing
```

Rendering was also checked against a production server (`next start`) with headless
Chromium at 1440×1000 and 390×844 for `/`, `/villages`, `/villages/sitheri-hills`,
`/experiences`, `/knowledge` and `/login`. Two defects were found this way and
fixed: the hero scrim was so heavy the landscape disappeared, and a scroll-linked
3D transform on the hero could move the photograph out of the paint area — it was
removed rather than patched.

## 5. Still open

- **No signed-in walkthrough.** The sandbox has no Supabase project, so the farmer,
  Mitra and admin portals were verified by typecheck, lint and build only. Their
  shells, primitives and navigation changed; their forms and server actions did not.
- **Empty catalogue is the honest state.** With no verified rows, `/experiences`
  and `/knowledge` render their designed empty states. They are not populated with
  sample data.
- **Deployment** needs the owner's Supabase project, `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_APP_URL`,
  and the migrations applied in filename order.
