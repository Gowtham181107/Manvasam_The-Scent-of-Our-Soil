# MANVASAM (மண் வாசம்) — Unified Frontend Codebase

A lightweight, modular **React + TypeScript + Vite + Tailwind CSS** frontend consolidating all 10 MANVASAM screens into one developer-ready codebase for integration with the existing Next.js / Supabase prototype.

---

## 1. Visual Refinement & Consolidation Summary

- **Cinematic Nature × Illustrated Heritage × Quiet Luxury:**
  - Elevated the Tourist Hero with golden-hour mist scrims, a quiet `01 / 03` pilot index anchor, and a custom hand-drawn SVG ridge horizon divider (`src/components/HeritageMotifs.tsx`).
  - Replaced repetitive boxed card grids with an asymmetrical editorial composition for **Kalrayan Hills**, **Sitheri Hills**, and **Raghunathapuram**.
  - Added a bespoke illustrated Tamil Nadu Pilot Corridor map (`IllustratedPilotCorridorMap`) with hand-drawn topographic contours and dashed travel-journal trails.
  - Added subtle contour watermarks (`BannerContourWatermark`) and top-accented metric cards across Farmer & Host, MANVASAM Mitra, and Administration portals.
- **Navigation & Shell:** Consolidated into `src/components/Navbar.tsx` and `src/components/Footer.tsx` with active route highlighting, responsive mobile drawer, and the bilingual `English | தமிழ் | हिन्दी` switcher.
- **Contrast & Accessibility:** Unified terracotta primary CTAs to `#994626` (`terracotta-accessible`) for >= 4.5:1 WCAG AA contrast with `#F6F4E9` ivory text, and added `prefers-reduced-motion` support in `src/styles/global.css`.

---

## 2. Project Structure

```text
manvasam-frontend/
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
├── vite.config.ts
├── public/images/
│   ├── pilot_kalrayan_hills.jpg
│   ├── pilot_sitheri_hills.jpg
│   └── pilot_raghunathapuram.jpg
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── styles/
    │   ├── variables.css
    │   └── global.css
    ├── components/
    │   ├── HeritageMotifs.tsx
    │   ├── Navbar.tsx
    │   ├── Footer.tsx
    │   ├── PortalBanner.tsx
    │   ├── PilotDestinationTemplate.tsx
    │   ├── StatusBadge.tsx
    │   └── VisitRequestForm.tsx
    └── pages/
        ├── TouristHomePage.tsx
        ├── TouristHomeMobileView.tsx
        ├── PilotVillagesPage.tsx
        ├── KalrayanHillsPage.tsx
        ├── SitheriHillsPage.tsx
        ├── RaghunathapuramPage.tsx
        ├── FarmerHostPortalPage.tsx
        ├── MitraPortalPage.tsx
        └── AdministrationPortalPage.tsx
```

---

## 3. Running Locally

```bash
cd manvasam-frontend
npm install
npm run dev
```

To create a production bundle:

```bash
npm run build
```

---

## 4. Screen Routes

| Route | Screen | Purpose |
| :--- | :--- | :--- |
| `/` | `TouristHomePage` | Cinematic hero, 3 pilot villages, illustrated corridor map, 4-portal directory |
| `/mobile` | `TouristHomeMobileView` | 390px mobile QA preview of Tourist Home |
| `/villages` | `PilotVillagesPage` | Pilot villages & micro-circuit discovery |
| `/villages/kalrayan-hills` | `KalrayanHillsPage` | Kalrayan Hills destination & visit request |
| `/villages/sitheri-hills` | `SitheriHillsPage` | Sitheri Hills destination & visit request |
| `/villages/raghunathapuram` | `RaghunathapuramPage` | Raghunathapuram destination & visit request |
| `/farmer` | `FarmerHostPortalPage` | Farmer & Host workspace (consent-first) |
| `/mitra` | `MitraPortalPage` | MANVASAM Mitra coordination & decision attribution |
| `/admin` | `AdministrationPortalPage` | Administration & live registry monitoring |

---

## 5. Unresolved Content & Image Placeholders (Pending Field Validation)

All pages strictly avoid fabricated data and preserve honest prototype states until verified:
- **Pilot Villages (`Kalrayan Hills`, `Sitheri Hills`, `Raghunathapuram`):** Marked `Pending Verification`; experience catalogues marked `Coming Soon` / `Experience details being verified`.
- **Host Availability & Accommodation:** Marked `Host availability to be confirmed`.
- **Tariffs & Capacities:** Marked `Unverified — pending local validation`.
- **Staff Portal Metrics:** Farmer & Host (`0` pending, `0` visits, `₹ 0` / `No settlement data recorded`), Mitra (`0` assigned, `0` in progress), Administration (`3` published villages, `0` bookings, `0` experiences, `0` grievances).

---

## 6. UI-Only Features Ready for Backend Integration

1. **Language Switcher (`Navbar.tsx`)** — Local toggle state; connect to i18n dictionary (`en`, `ta`, `hi`).
2. **Visit Request Form (`VisitRequestForm.tsx`)** — Shows local confirmation banner; wire to Supabase `visit_requests` insert with RLS.
3. **Farmer Accept/Decline & Host Controls (`FarmerHostPortalPage.tsx`)** — Wire to authenticated Farmer custodian queries and mutations.
4. **Mitra Farmer-Decision Attribution (`MitraPortalPage.tsx`)** — Wire to server-guarded Mitra attribution endpoint enforcing explicit farmer consent.
5. **Admin Live Registry (`AdministrationPortalPage.tsx`)** — Replace static `3 / 0 / 0 / 0` summary cards with live Supabase counts.
