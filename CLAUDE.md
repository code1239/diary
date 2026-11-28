# Defter — notes for Claude

Personal journal ("defter" = notebook) for web and Android. The user writes in Turkish; answer in Turkish. Product decisions live in `docs/SPEC.md` — read it before adding features, and update it when a decision changes.

## Layout (npm workspaces monorepo)

```
apps/web        Next.js 16 (App Router) — web UI + the JSON API the mobile app uses. Deployed on Vercel.
apps/mobile     Expo SDK 58 / React Native (Expo Router). Android first; iOS-ready code.
packages/shared @diary/shared — zod schemas, types, TR/EN messages, mood scale, tag colours,
                calendar/date helpers, TipTap JSON → text/HTML/Markdown, export renderers.
docs/SPEC.md    Product decisions agreed with the user.
```

Anything both apps need (validation, copy, formatting, constants) goes in `packages/shared`, not duplicated. It ships TypeScript sources (`transpilePackages` on web, Metro on mobile); no build step.

## Commands

Run from the repo root unless noted.

```bash
npm install                      # all workspaces
npm run dev:web                  # Next dev server (apps/web/.env.local needs DATABASE_URL)
npm run dev:mobile               # Expo dev server
npm run typecheck                # tsc in every workspace
npm run lint                     # web ESLint; mobile: (cd apps/mobile && npx expo lint)
npm test                         # shared package unit tests (vitest)
npm run build:web                # production build

npm run db:generate -w web       # drizzle-kit: new migration from src/db/schema.ts
npm run db:migrate -w web        # apply migrations (Neon or local, see below)
npm run seed:admin -w web        # create/reset the admin from ADMIN_EMAIL / ADMIN_PASSWORD
```

Before calling work done: typecheck, lint, tests; for web UI changes also look at the page in a browser (Playwright is preinstalled in cloud sessions); for mobile changes also run `EXPO_OFFLINE=1 npx expo export --platform android` in `apps/mobile` to prove the bundle builds.

## Architecture

- **One API, two clients.** Route handlers under `apps/web/src/app/api/v1/*` are the only way the mobile app touches data. Web pages read through the same data layer (`src/lib/entries.ts`, `src/lib/users.ts`) directly in Server Components and call the API from Client Components. Only the web server talks to Postgres.
- **Auth** (`src/lib/session.ts`): opaque random tokens; only their SHA-256 is stored in `sessions`. Web gets an httpOnly cookie (`defter_session`), mobile gets the token in the login response (`client: "mobile"`) and sends `Authorization: Bearer`. 60-day sliding expiry. `route()` in `src/lib/api.ts` wraps every handler: resolves the user, enforces `mustChangePassword` and admin role, turns errors into `{ error: { code } }`.
- **Error codes are translation keys**: an API `code` maps to `errors.<code>` in `packages/shared/src/i18n.ts`. Add both TR and EN when adding a code (the type forces EN to match TR; a test checks key parity).
- **Accounts are invite-only**: no sign-up. An admin creates users with a temporary password (`mustChangePassword = true`).
- **Entries**: TipTap JSON in `content` plus a derived `content_text` (search, excerpts, word count) — always set both via `textFields()`. Soft delete (`deleted_at`), purged after 30 days by the Vercel cron `/api/cron/purge-trash` and opportunistically when the trash is listed.
- **Dates** are local calendar days as `YYYY-MM-DD` strings. The server allows `today + 1 day` (UTC slack); clients enforce "no future dates" with the user's local day. Stats take `today` from the client so streaks follow the user's timezone.
- **Search** uses `ILIKE` backed by `pg_trgm` GIN indexes (works for Turkish İ/ı without stemming). Tag filters match entries that have *all* selected tags. Tags are stored normalised (`normalizeTag`: trimmed, Turkish-lowercased).
- **Mood** is optional, integer 1–10, with emoji + colour per score in `packages/shared/src/mood.ts`.

## Web (apps/web)

- Next.js 16: `params`, `searchParams`, `cookies()` are async; `middleware` is now `proxy` (none used). Read `node_modules/next/dist/docs/` before using an API you're unsure of (see `apps/web/AGENTS.md`).
- `cacheComponents` is deliberately **off**: every page is per-user and dynamic, and with it on every session read needs a Suspense boundary. Don't turn it on casually.
- DB driver (`src/db/index.ts`): Neon serverless for real URLs, node-postgres for `localhost`/`127.0.0.1` (Neon's driver speaks WebSockets a local Postgres doesn't). Scripts in `scripts/` use the same rule via `scripts/env.ts`.
- After `db:generate`, check the SQL. `drizzle/0000_init.sql` starts with `CREATE EXTENSION IF NOT EXISTS pg_trgm;`, added by hand; keep it there.
- Design: "ruled school notebook in fountain-pen ink". Tokens are CSS variables in `src/app/globals.css` (paper/ink/pen/rule/margin, dark variants under `.dark`); fonts Literata (entries/headings) + Instrument Sans (UI). The editor page (`.ruled`) lines up text with `--line`; keep new editor typography on multiples of it. Theme switching via `next-themes` (class strategy).
- The React Compiler lint rules are on: no setState in effects, no ref writes during render. The editor's autosave lives in a plain class (`src/lib/autosave.ts`) for that reason.

## Mobile (apps/mobile)

- Expo SDK 58, React Native 0.88, React Compiler on, typed routes. Routes in `src/app/`, everything else in `src/components` / `src/lib`. Read `apps/mobile/AGENTS.md`.
- In cloud sessions `docs.expo.dev` and the Expo API are blocked: verify APIs from the installed `.d.ts` files, and run Expo CLI with `EXPO_OFFLINE=1` (e.g. `EXPO_OFFLINE=1 npx expo install <pkg>`, which still picks SDK-matched versions).
- API base URL: `EXPO_PUBLIC_API_URL` (`.env` locally, `eas.json` env for builds). Token in `expo-secure-store`; device-only preferences (theme, lock, reminder) in AsyncStorage (`src/lib/settings.tsx`). Language comes from the account (`user.locale`), falling back to the device.
- Editor: TenTap (`@10play/tentap-editor`, TipTap in a WebView) restricted to the same marks/nodes as the web editor (`src/components/rich-editor.tsx`). The ruled page is CSS injected into the WebView. Some TenTap types are too deep for tsc — those spots are cast on purpose.
- Route groups are guarded with `Stack.Protected` in `src/app/_layout.tsx` (login → forced password change → app). The app lock overlay is `src/components/lock-screen.tsx` + `src/lib/lock.tsx`.
- Adding a library with native code means the next build must be a new dev/EAS build; Expo Go only has bundled modules.

## Deployment

- **Vercel**: project Root Directory = `apps/web` (install runs at the repo root through workspaces). Functions in `fra1` (`apps/web/vercel.json`), next to Neon in Frankfurt; don't remove it. Env vars set by the user in the Vercel dashboard: `DATABASE_URL` (Production only, or via the Neon integration), `CRON_SECRET`, and `ADMIN_EMAIL` / `ADMIN_PASSWORD` for the first admin. Never ask for production secrets in chat.
- **The build sets up the database**: `vercel.json` `buildCommand` runs `npm run db:deploy` (`scripts/deploy-db.ts`) before `next build` — applies pending migrations, then creates an admin only if none exists (never touches existing users). It skips when `DATABASE_URL` is unset. So a migration reaches production on the next deploy: check its SQL for anything destructive before pushing.
- **Commit identity matters** (same Vercel Hobby rule as the user's `accountant` project): Vercel blocks deployments whose commit author isn't the account owner. In every new checkout run
  `git config user.name "code1239"` and `git config user.email "40316183+code1239@users.noreply.github.com"`.
- **Android**: `cd apps/mobile && npx eas-cli@latest build --platform android --profile preview` gives an installable APK. Set the real API URL in `eas.json` first.

## Local database in a cloud session

```bash
P=/usr/lib/postgresql/16/bin; D=/var/tmp/pgdiary
mkdir -p $D && chown postgres:postgres $D
su postgres -c "$P/initdb -D $D/data -U postgres --auth=trust"
su postgres -c "$P/pg_ctl -D $D/data -l $D/log -o '-p 5433 -k $D' start"
psql -h 127.0.0.1 -p 5433 -U postgres -c "create database diary"
# apps/web/.env.local: DATABASE_URL=postgres://postgres@127.0.0.1:5433/diary
```
