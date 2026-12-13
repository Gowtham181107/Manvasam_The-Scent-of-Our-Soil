# MANVASAM (மண் வாசம்) — Phase 1 Foundation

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

3. Apply database migration and seed data in Supabase:
   - Run `supabase/migrations/202612090001_phase1_foundation.sql`
   - Run `supabase/seed.sql` (seeds roles, permissions, and the 3 preliminary pilot villages: Kalrayan Hills, Sitheri Hills, and Raghunathapuram, all marked `pending_verification`).

4. Verify & run:
   ```bash
   npm run typecheck
   npm run lint
   npm run build
   npm run dev
   ```
