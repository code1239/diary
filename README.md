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

### 1. Neon database
1. Create a new project at [neon.tech](https://neon.tech) and choose the **Frankfurt (eu-central-1)** region.
2. Copy the **pooled** connection string (the one containing `-pooler`).

### 2. Prepare the database (on your computer)
```bash
npm install
cp apps/web/.env.example apps/web/.env.local
# put DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD and CRON_SECRET into apps/web/.env.local
npm run db:migrate -w web      # creates the tables
npm run seed:admin -w web      # creates the first admin account
```
Generate `CRON_SECRET` with `openssl rand -hex 32`.

### 3. Vercel
1. Import the GitHub repository into Vercel.
2. Set **Root Directory** to `apps/web` (framework: Next.js, other settings default).
3. Add the environment variables `DATABASE_URL` and `CRON_SECRET` (same values as above).
4. Deploy. Functions run in the `fra1` region, close to Neon, and the trash is purged automatically every night.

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
