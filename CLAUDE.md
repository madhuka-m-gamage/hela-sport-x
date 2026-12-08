# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## What this is

HELASPORTX, a live sports directory and mini-game site for Sri Lanka (https://www.helasportx.lk). Next.js 16 App Router, React 19, Tailwind 4, Supabase, deployed on Vercel. The package is still named `sports-hub`, and older comments and SQL say "Sports Hub". Branching and release rules are in `AGENTS.md` and `docs/WORKFLOW.md`.

## Commands

```bash
npm ci                                  # a fresh worktree has no node_modules
npm run dev                             # http://localhost:3000
npm run build
npm run lint
npx eslint path/to/file.tsx             # one file
npm run typecheck                       # typegen first: LayoutProps etc. are generated
npm test                                # tests/*.test.ts
node --experimental-strip-types --test tests/translate-url.test.ts   # one test file
bash scripts/ci.sh                      # everything CI runs
```

`scripts/export-seed-profiles-csv.mjs` currently fails its own status check on `SH001`, so `data/seed-profiles.csv` cannot be regenerated with it.

Tests use Node's runner without a bundler, so they can only import modules with no extensionless imports, and import them with the `.ts` ending.

Env vars (`.env.local`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`. The app builds with none of them, but the home and profile pages crash at runtime without the two public Supabase ones. For local work without a database, set `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:9` and any key to get the built-in data.

## Hooks

`.claude/hooks/` blocks pushes to `main` and `staging`, edits to `.env*` files and edits to already committed migrations, and runs ESLint on each edited JS/TS file. When a turn ends with uncommitted TypeScript changes, another hook type-checks the project.

## Architecture

### Authorization lives in the database

Server actions (`actions.ts` beside their routes) validate input shape, then call a Postgres function with `supabase.rpc(...)`. The function and Row Level Security decide who may do what, including admin, moderator and data-editor roles. A permission change is a new migration, not a check added in TypeScript.

Four Supabase clients in `lib/supabase/`:

| File | Use |
| --- | --- |
| `server.ts` | Public reads, no session. Returns `null` without env vars. |
| `auth-server.ts` | Signed-in server code. `getSignedInUser()` calls `connection()`, so its page is dynamic. |
| `client.ts` | Browser. Guard with `hasSupabaseBrowserEnv()`. |
| `service.ts` | Secret key, bypasses RLS. Only for push notification targets and expired story cleanup. |

`proxy.ts` (Next 16's name for middleware) refreshes the session only on the paths in its `matcher`. A new route that needs login must be added there.

### Directory data has two sources

`lib/directory-data.ts` reads listings from Supabase and falls back to the TypeScript records in `data/` (the original 50, ids `SH###`) when Supabase is missing, errors or returns nothing. Keep both paths working when you change the shape of a listing.

- A public listing without a current `SOURCE_LISTED_RECORD` source is hidden. Never invent listing data; a new listing in a migration needs its source rows.
- `Profile.id` is the legacy `SH###` id when there is one, otherwise the slug.
- Supabase returns at most 1,000 rows per request, so bulk reads are paged.
- Renaming a slug also needs an entry in `renamedSlugs` in `app/directory/[slug]/page.tsx`.

### Caching

`cacheComponents` and `partialPrefetching` are on. Anything that reads cookies, params or the request path must sit under `<Suspense>`; cached reads use `"use cache"` with `cacheLife`. `proxy.ts` deliberately leaves public pages alone so they stay prerendered.

### Games (the Arena)

`/games` and `/play/*` swap the site header and footer for the Arena shell (`app/layout.tsx`, `components/arena-shell.tsx`). Each game is a route, a `components/*-game.tsx` client component and rules or physics in `lib/`. Leaderboards and live rooms are scored by SQL functions, some of which repeat the TypeScript physics (for example `longjump_calc` and `lib/longjump-physics.ts`). Change both together.

### Migrations

`supabase/migrations/` is not the full history (numbers 002–007, 024–035 and 040 are absent), so the files cannot rebuild the database from empty, and some objects the code uses are defined nowhere in the repo. There is no Supabase CLI config. Add a new numbered file for every change; every public table needs RLS enabled. `supabase/checks/after_migrations_check.sql` is a read-only count check covering migrations up to 021.

## Conventions

- Comments are tagged `Update N` after the release that added the code, and are written in plain English.
- `lib/site-info.ts` holds the site name, URL and legal-page date. `mailtoLink()` there returns a `/contact` link, not a `mailto:`.
- `website/` is an old copy of two files that nothing imports. Edit `components/` and `lib/`.
