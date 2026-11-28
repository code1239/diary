# Defter

A personal journal app for the web (Next.js) and Android (Expo). *Defter* means "notebook" in Turkish.

Product decisions live in [`docs/SPEC.md`](docs/SPEC.md) and developer notes in [`CLAUDE.md`](CLAUDE.md).

## Features

- Rich-text entries (bold, italic, headings, lists) with autosave
- Optional 1–10 mood score per entry, with calendar and statistics views
- Tags, full-text search, and date and mood filters
- Trash with 30-day retention
- Export as JSON backup, Markdown or PDF
- Turkish and English, light and dark themes
- Android: optional fingerprint/PIN lock and a daily reminder
- Invite-only accounts: no public sign-up

## Structure

| Folder | What it is |
|---|---|
| `apps/web` | Next.js web app and the API (`/api/v1`) used by the mobile app. Deployed on Vercel. |
| `apps/mobile` | Expo / React Native Android app. |
| `packages/shared` | Code shared by both: validation, translations (TR/EN), mood scale, calendar, export. |

## First-time setup

Nothing has to run on your computer: every Vercel build first runs `npm run db:deploy` (`apps/web/scripts/deploy-db.ts`), which applies pending migrations and creates the first admin if there is none. Already-applied migrations are skipped and existing users are never changed, so redeploys keep all data.

### 1. Vercel project
1. Import the GitHub repository into Vercel.
2. Set **Root Directory** to `apps/web` (framework: Next.js, other settings default). The build command comes from `apps/web/vercel.json`.

### 2. Neon database
In the Vercel project: **Storage → Create Database → Neon**, region **Frankfurt (eu-central-1)**, and connect it to the **Production** environment. This adds `DATABASE_URL` automatically.
(Or create the project at [neon.tech](https://neon.tech) yourself and add its **pooled** connection string — the one containing `-pooler` — as `DATABASE_URL`.)

Don't give preview deployments the production `DATABASE_URL`, or their migrations would run on real data; either leave it Production-only (preview builds then skip the database step) or let the Neon integration create a branch per preview.

### 3. Environment variables (Vercel → Settings → Environment Variables)
| Name | Value |
|---|---|
| `CRON_SECRET` | a random string, e.g. `openssl rand -hex 32` |
| `ADMIN_EMAIL` | the first admin's email |
| `ADMIN_PASSWORD` | a temporary password (min 8 characters); you're asked to change it on first sign-in |

Deploy. Functions run in the `fra1` region, close to Neon, and the trash is purged automatically every night. After the first successful deploy you can delete `ADMIN_PASSWORD`; it is only used while no admin exists.

### 4. Android app
1. Replace `https://CHANGE-ME.vercel.app` in `apps/mobile/eas.json` (two places) with your Vercel URL.
2. Build an APK:
   ```bash
   cd apps/mobile
   npx eas-cli@latest login
   npx eas-cli@latest build --platform android --profile preview
   ```
3. When the build finishes, download the APK from the link and install it on your phone.

## Development

```bash
npm run dev:web        # http://localhost:3000
npm run dev:mobile     # Expo; the emulator uses http://10.0.2.2:3000 as the API URL by default
npm run typecheck && npm run lint && npm test
```

The mobile app uses native modules (editor, lock, notifications), so a **development build** is recommended over Expo Go:
`npx eas-cli@latest build --platform android --profile development`.

## Usage notes

- Sign-up is closed. An admin adds users from the **Users** page with an email and a temporary password; the user changes it on first login.
- Entries are saved automatically. Deleted entries stay in the trash for 30 days.
- Export: Settings → JSON backup, Markdown or PDF.
