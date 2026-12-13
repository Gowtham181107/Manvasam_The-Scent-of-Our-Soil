# MANVASAM — Deployment runbook

A repeatable procedure for taking this repository to a running environment, and for
getting back out safely. Written to be followed by someone who did not build it.

No secret values appear in this document. Every value named here lives in the
platform's environment settings, never in git.

---

## 0. What you need before starting

- The Supabase project ref (`lulzfsazkydnttdsptxu` for the current pilot project)
  and its database password.
- A deployment platform account for this repository (Vercel is assumed below,
  because `vercel.json` is present; any platform that can run Next.js and a daily
  cron works).
- The demo account password, held separately by the project owner.

---

## 1. Environment variables

Set these in the platform, never in a committed file. `.env.local` is gitignored
and must stay that way.

| Variable | Scope | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | public | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Publishable/anon key — safe for the browser, RLS is the gate |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** | Privileged client used by the maintenance route; never imported into a client component |
| `NEXT_PUBLIC_APP_URL` | public | Absolute URL used in links and callbacks |
| `CRON_SECRET` | **server only** | Bearer secret for `/api/maintenance/expiry` |

Verify without printing values:

```bash
node -e "for (const k of ['NEXT_PUBLIC_SUPABASE_URL','NEXT_PUBLIC_SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY','NEXT_PUBLIC_APP_URL','CRON_SECRET']) console.log(k, process.env[k] ? 'set' : 'MISSING')"
```

---

## 2. Database migrations

### 2.1 Current state

Twelve migrations, applied in filename order. The live project records ten of them
under legacy version strings (`2026121307xxxx`) and the two `202612150001` /
`202612150002` migrations were applied by hand. All twelve schema effects are
present; see `docs/checkpoint-06.md` §2 for the mapping.

### 2.2 Applying a new migration, by hand (safe, current method)

```bash
# 1. Read it first. Nothing here is applied blind.
cat supabase/migrations/<file>.sql

# 2. Apply with the session pooler connection string from the dashboard.
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/migrations/<file>.sql
```

Every migration in this repository is written to be safe to re-run: `if not exists`,
`create or replace`, and additive columns only.

### 2.3 Using the CLI (only after the history repair)

```bash
supabase migration repair --status applied 202612090001 202612090002 202612130001 \
  202612140001 202612140002 202612140003 202612140004 202612140005 202612140006 \
  202612140007 202612150001 202612150002
supabase migration list      # expect: nothing pending
supabase db push             # safe only once the list is empty
```

**Never run `db push` or `db reset` before the repair.** `db push` would replay
every migration; `db reset` destroys data.

### 2.4 Verify after applying

```sql
select count(*) from pg_class where relnamespace='public'::regnamespace and relkind='r';  -- 32
select count(*) from pg_tables where schemaname='public' and not rowsecurity;             -- 0
select count(*) from pg_policies where schemaname='public';                              -- 76
```

---

## 3. Build and deploy

```bash
npm ci
npm run typecheck && npm run lint && npm test && npm run build
```

Deploy the default branch with the environment variables from §1. Do not deploy a
branch whose tests fail.

---

## 4. Post-deployment verification

Run these in order; each one tells you whether the next is meaningful.

```bash
BASE=https://<your-deployment>

curl -s "$BASE/api/health"
# expect: {"service":"manvasam","phase":1,"status":"ok",
#          "supabaseConfigured":true,"databaseReachable":true}

curl -s -o /dev/null -w "%{http_code}\n" "$BASE/"                 # 200
curl -s -o /dev/null -w "%{http_code}\n" "$BASE/villages"         # 200
curl -s -o /dev/null -w "%{http_code}\n" "$BASE/admin"            # 307 → /login
curl -s -o /dev/null -w "%{http_code}\n" "$BASE/does-not-exist"   # 404
```

If `databaseReachable` is `false` while `supabaseConfigured` is `true`, the app is
running but cannot reach Postgres — check the URL, the project status, and any
network allowlist. Pages degrade to their empty states rather than erroring.

---

## 5. Cron activation

1. Set `CRON_SECRET` in the platform (a long random string).
2. Deploy. `vercel.json` declares a daily 02:00 UTC run of
   `/api/maintenance/expiry`.
3. **Confirm it is actually scheduled** in the platform's cron/schedules view. A
   committed `vercel.json` is a declaration, not proof.
4. Prove the endpoint by hand before trusting the schedule:

```bash
curl -s -X POST "$BASE/api/maintenance/expiry"                       # expect 401 {"error":"unauthorized"}
curl -s -X POST -H "Authorization: Bearer $CRON_SECRET" \
     "$BASE/api/maintenance/expiry"                                  # expect {"ok":true,"released":N,...}
```

5. Run it twice. The second run must return `released: 0`. That is the idempotency
   proof, and it is also how you know the sweep is not double-notifying.

---

## 6. First-run data checks

```sql
-- no village may be confirmed-bookable without a capacity
select name_en, daily_visitor_capacity, verification_status from public.villages order by village_code;

-- nothing should be holding seats
select count(*) from public.booking_capacity_holds;
select count(*) from public.booking_capacity_holds h
  left join public.bookings b on b.id = h.booking_id where b.id is null;   -- must be 0

-- the audit trail should be recording
select action, entity_type, created_at from public.audit_logs order by created_at desc limit 10;
```

A village with a `null` capacity is expected until a field officer configures one:
the platform will refuse to confirm bookings there, which is the safeguard working.

---

## 7. Rollback and recovery

**Application rollback:** promote the previous deployment in the platform. The
database is not affected by an app rollback.

**Migration rollback:** there is no `down` migration, by design. Each migration is
additive. To undo one, write a new forward migration that reverses it. Never edit
an applied migration.

**Database backup:** take a Supabase backup (or a `pg_dump`) **before** applying a
migration to a project that holds real records:

```bash
pg_dump "$DATABASE_URL" --no-owner --format=custom --file=manvasam-$(date +%F).dump
```

Restore into a *new* project first, verify, then decide.

**If a migration fails halfway:** stop. Do not re-run it blind. Inspect
`supabase_migrations.schema_migrations`, inspect the objects it created, and write
a corrective migration for what is missing. Additive statements make this
tractable.

**If the cron starts failing:** the route logs `[maintenance/expiry] sweep failed`
with the database reason and returns 502. Capacity still self-heals inside every
booking attempt for the village being booked, so a failing cron is a degraded
state, not an outage.

---

## 8. Do not

- Do not commit `.env.local` or any key.
- Do not run `supabase db reset` against a project with real records.
- Do not run `supabase db push` before the history repair.
- Do not mark a migration applied without checking its objects exist.
- Do not set a village capacity, verify a village, or publish knowledge on behalf
  of a community. Those are field decisions, recorded with a reason.
