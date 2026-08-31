# Reps Tracker

A mobile-first PWA for tracking daily reps, gym sessions, runs, and activities — built with Next.js, React 19, Tailwind 4, and Supabase. Install it from Safari via **Share → Add to Home Screen** for the full experience (offline support + push notifications, iOS 16.4+).

## Getting Started

```bash
npm install
npm run dev
```

Environment variables live in `.env.local` (see the "Environment variables" section below).

## Database migrations (Supabase)

Schema changes are **versioned migration files** in `supabase/migrations/`, applied in order by the Supabase CLI — no more running one-off SQL scripts by hand.

### One-time setup

```bash
npm install -g supabase        # if the CLI isn't installed yet
supabase login
supabase link --project-ref djdncymhvmaaoxxhzbbk
```

Your live database already has the baseline migrations applied manually, so tell the CLI once:

```bash
npm run db:mark-applied        # marks the 20240101* baseline as applied (no-op on the DB)
```

### Day-to-day workflow

| Task | Command |
|---|---|
| Apply pending migrations to the linked project | `npm run db:push` |
| Snapshot the live schema into a new migration file | `npm run db:pull` |
| Regenerate TypeScript types after schema changes | `npm run db:types` |
| Reset a local database (`supabase start` required) | `npm run db:reset` |

### Making a schema change

1. Create `supabase/migrations/<timestamp>_<name>.sql` (timestamp > existing ones, e.g. `20260901000000_add_x.sql`).
2. `npm run db:push` — the CLI tracks what has been applied in `supabase_migrations.schema_migrations`, so each file runs exactly once.
3. `npm run db:types` and commit both the migration and the updated types.

## Push notification reminders

A daily Vercel Cron job hits `GET /api/cron/reminders`, which sends a web push to every enrolled device. The message is **smart**: it computes today's reps vs. the year-to-date daily pace and your current streak, and stays quiet if you're already done for the day.

Requirements:

- **iOS 16.4+** — web push only works in the installed PWA (added to Home Screen), not in a Safari tab.
- The service worker (`public/sw.js`) handles `push` and `notificationclick` events.

### Setup

1. **VAPID keys** — already generated in `.env.local` (`NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`). To rotate: `npx web-push generate-vapid-keys`.
2. **Vercel environment variables** (Production): `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_CONTACT`, `SUPABASE_SERVICE_ROLE_KEY` (Dashboard → Settings → API), and `CRON_SECRET` (any random string).
3. **Cron schedule** — `vercel.json` runs the job daily. To change your reminder time, set it in the app's Settings screen and copy the shown cron expression into `vercel.json`.

To test the endpoint manually:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://your-app.vercel.app/api/cron/reminders
```

## Environment variables

| Variable | Where | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | client | Supabase project access |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | client | Web push subscription |
| `VAPID_PRIVATE_KEY` / `VAPID_CONTACT` | server (Vercel) | Signing push messages |
| `SUPABASE_SERVICE_ROLE_KEY` | server (Vercel) | Cron route reads cross-user data |
| `CRON_SECRET` | server (Vercel) | Auth for `/api/cron/reminders` |

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm run test` / `test:run` | Vitest unit tests |
| `npm run test:e2e` | Playwright e2e tests |
| `npm run db:push` / `db:pull` / `db:types` / `db:reset` / `db:mark-applied` | Supabase CLI workflows |
