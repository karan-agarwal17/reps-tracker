# Reps Tracker

[![CI](https://github.com/karan-agarwal17/reps-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/karan-agarwal17/reps-tracker/actions/workflows/ci.yml)

A mobile-first web app for tracking daily reps, gym sessions and runs. It installs
to the iPhone home screen and sends push reminders, with no App Store involved.

Built with Next.js 16, React 19, TypeScript, Tailwind 4 and Supabase.

## What it does

* **Daily view.** Log reps in a couple of taps, with activity rings and a streak.
* **Goals with a pace.** Set weekly or yearly targets and see the daily number you
  need to hit them.
* **Seasons and badges.** Restart a season at any time without losing history.
* **Weekly plan.** Drag and drop workouts across the week.
* **Reminders that know when to stay quiet.** A daily job sends a push only if
  you still have reps left for the day.
* **Works with a bad connection.** The app shell is cached, and gym sessions and
  runs logged offline are queued and synced when you reconnect.

## How the code is organised

| Layer | Path | Job |
|---|---|---|
| Pages | `src/app` | Next.js App Router screens and the reminder endpoint |
| Data hooks | `src/hooks/data` | SWR caching and optimistic updates |
| Services | `src/lib/services` | Goals, streaks, seasons and badges |
| Repositories | `src/lib/repositories` | Most of the Supabase queries |
| Schemas | `src/lib/schemas` | Zod validation of user input |
| Database | `supabase/migrations` | Versioned SQL, with row-level security |

The scoring and reminder rules are plain functions with no database or network
calls, so they are easy to unit test.

## Tests

CI runs lint, type checks, 83 unit tests, a production build and 7 Playwright
tests on every push to `main`.

```bash
npm install
npm run test:run
npm run test:e2e
```

## Run it yourself

```bash
npm install
npm run dev
```

You need a Supabase project. Environment variables, migrations and push
notifications are covered in [docs/setup.md](docs/setup.md).
