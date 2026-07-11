# Habit tracker

A calm, weekly habit tracker. Habits are grouped into **Work** and
**Home & wellbeing**, checked off against real calendar dates, and viewed
week by week — so history accumulates rather than resetting.

Built with Next.js 15 (App Router), TypeScript, Drizzle ORM, Postgres,
and Auth.js v5 (email + password, JWT sessions).

## Architecture

```
src/
  domain/        Pure functions: week maths, completion stats. No framework,
                 no DB — fully unit-tested (vitest).
  db/            Drizzle schema + client. Postgres via node-postgres.
  lib/
    auth.config.ts   Edge-safe auth config (used by middleware)
    auth.ts          Full auth config: Credentials provider + bcrypt
    actions.ts       Server actions — the application layer
  components/    Client components (week grid with optimistic updates,
                 add-habit form)
app/             Routes: dashboard (/), /login, /register, auth API
middleware.ts    Route protection (Edge runtime — imports only auth.config)
```

Design decisions worth knowing:

- **Checks are stored per calendar date** (`habit_checks` has a unique
  `(habit_id, date)` constraint). "New week" is navigation, not deletion —
  your history is never thrown away.
- **The domain layer is pure.** Week-start logic, date arithmetic, and
  stats have no imports from Next, Drizzle, or Node APIs, so they're
  trivially testable and portable.
- **Auth is split in two files** because Next.js middleware runs on the
  Edge runtime, which can't load `pg` or `bcryptjs`. `auth.config.ts` is
  edge-safe; `auth.ts` adds the Node-only pieces and is only imported
  server-side.
- **Optimistic UI** via React `useOptimistic` — checks flip instantly,
  then reconcile with the server action.

## Local development

Prerequisites: Node 20+, a Postgres database (local or hosted).

```bash
npm install
cp .env.example .env      # then fill in the values
npm run db:push           # creates tables from the Drizzle schema
npm run dev
```

Environment variables (`.env`):

| Variable       | What it is                                              |
| -------------- | ------------------------------------------------------- |
| `DATABASE_URL` | Postgres connection string                              |
| `AUTH_SECRET`  | Session signing key — `openssl rand -base64 32`         |
| `AUTH_URL`     | `http://localhost:3000` locally; your prod URL deployed |

## Tests

```bash
npm test          # domain unit tests (vitest)
npm run typecheck # strict TypeScript across the project
```

## Deploying (Vercel + Neon — both have free tiers)

1. **Database**: create a project at [neon.tech](https://neon.tech), copy
   the connection string (use the pooled one for serverless).
2. **Push the schema** from your machine:
   ```bash
   DATABASE_URL="<neon-connection-string>" npm run db:push
   ```
3. **Deploy**: push this repo to GitHub, import it in
   [vercel.com](https://vercel.com), and set three environment variables
   in the project settings:
   - `DATABASE_URL` — the Neon connection string
   - `AUTH_SECRET` — `openssl rand -base64 32`
   - `AUTH_URL` — your deployment URL, e.g. `https://your-app.vercel.app`
4. Deploy. Visit `/register`, create your account, and you're off.

New accounts are seeded with a starter set of habits (editable/deletable).

## Roadmap ideas

- `renameHabit` action exists but has no UI yet — inline editing is a
  natural next slice.
- Streaks and a monthly view — the per-date check model already supports
  both; they're pure domain functions plus a page.
- A shareable read-only weekly summary (e.g. for a manager) — add a
  signed share token per user; the grid component can be reused as-is.
- Habit archiving (schema supports `archived_at`; no UI yet).
