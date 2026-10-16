# EF Hult Prize at Zewail City: website and admin

The public site and admin panel for the EF Hult Prize campus program at Zewail City.
The original product brief is in [docs/BRIEF.md](docs/BRIEF.md).

- **Stack:** Next.js 15 (App Router, TypeScript), Tailwind CSS 4, Supabase (Postgres, Auth, Storage), Vercel.
- **Admins** run everything from `/admin`. They never need code or database access.

## Getting started

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local` and fill in the Supabase values (see [Supabase setup](#supabase-setup)).
3. Start the dev server with `npm run dev`, then open http://localhost:3000.

The first account that signs in becomes the first admin. That admin invites everyone else from the admin panel.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` / `npm start` | Production build and serve |
| `npm run lint` | ESLint |
| `npm run test:db` | Runs the real migrations and seed in PGlite (Postgres in WASM) and tests the schema and RLS as anon, editor and admin. No Docker needed. |
| `npm run test:e2e` | Playwright against a production build (`npm run build` first) and the Supabase project in `.env.local`. Creates throwaway `@hult-zc.test` accounts and `E2E `-prefixed content, and removes all of it (including audit rows) afterwards. |

Before `npm run build`, stop any `next dev` server: both write to `.next`, and a running dev server will corrupt the production build.

## Project layout

```
src/
  app/
    [lang]/              public site in en + ar (static and ISR, cookie-less Supabase client)
    admin/layout.tsx     admin root layout (English only)
    admin/login          sign in (password or magic link)
    admin/auth/callback  magic-link, invite and recovery landing
    admin/(panel)/       everything behind login; layout calls requireStaff()
  components/
    ui/                  Button, Stamp, Squiggle: the brand primitives
    icons/               custom inline SVG icon set
    site/                header, footer, mobile menu
  lib/
    admin/resources.ts   declarative config for simple content types (fields, labels, help text)
    admin/actions.ts     generic save / publish / duplicate / trash / restore / delete-forever actions
    data/public.ts       all public reads (anon client, RLS-filtered); preview reuses them with a signed-in client
    image-client.ts      in-browser resize (max 2000px) + WebP encode + direct upload to storage
    i18n/                dictionaries/en.ts + ar.ts, localePath(), langFrom()
    supabase/            server.ts (user + public), client.ts (browser), admin.ts (service role, server-only)
    auth.ts              getProfile / requireStaff / requireAdmin
supabase/
  migrations/            schema, RLS, triggers, storage bucket
  seed.sql               current season, 6 committees, 12 academy sessions, About page facts
  tests/                 PGlite stubs and RLS tests
```

## Data and security model

- **Seasons.** Everything belongs to a season. Exactly one season is `is_current`. Admins switch it with the `set_current_season()` RPC.
- **Status and soft delete.** Content tables have `status` (`draft` | `published`) and `deleted_at`.
  - Anonymous visitors only see published, non-deleted rows.
  - Startups also need `show_publicly`.
  - Event photos need `show_publicly` and a visible parent event.
  - Competition results also need `seasons.competition_published`.
- **Roles.** These live in `profiles.role` (`admin` | `editor` | null).
  - Editors create and edit everything. They can only trash or restore their own rows, and can't hard delete.
  - Admins can do everything.
  - A user with a null role has no access. This covers stray sign-ups; public sign-up is also disabled.
  - Database triggers block non-admins from changing roles, and block removing the last admin.
- **Audit log.** A trigger on every content table writes to `audit_log`: actor, action, table, record, changed fields. The `trash`, `restore`, `publish` and `unpublish` actions are detected automatically.
- **Trash.** `purge_trash()` runs daily through pg_cron and hard-deletes rows that have been trashed for more than 30 days.
- **Storage.** There is one public `media` bucket. Staff upload to it, and only admins or the uploader can delete. Images are resized to WebP in the browser before upload. SVG uploads are not allowed.
- **Service-role key.** It's only used in `src/lib/supabase/admin.ts`, which is marked `server-only`.
- **Rendering.** Markdown is rendered without raw HTML.

## Admin architecture

- **Simple content types** (people, academy, committees, team, pages, startups, sponsors, news, FAQ) are driven by `src/lib/admin/resources.ts`. One config entry gives a list page, a form with inline validation, draft/publish, duplicate and trash. Validation runs in the browser and again on the server, from the same code (`validate.ts`).
- **Events** have a custom flow (`src/app/admin/(panel)/events`): type picker, reorderable points, speakers (pick or create inline), photo uploader (multi-file, compressed on device, required alt text, reorder, cover, per-photo public consent), numbers.
- **Startups**: public only when `status = published` AND `show_publicly` (team consent). Their photos (`startup_images`) follow the same rule via RLS. The config's `gallery` field type syncs the child photo table on save.
- **Competition**: `/admin/competition` picks the season's competition-day event, edits finalists/results, and toggles `seasons.competition_published` (admins only). Until then `/competition` returns 404 and results are blocked by RLS.
- **Contact form** (`src/app/(public)/faq/actions.ts`): honeypot field, minimum fill time, server-side validation, rate limit of 3 messages per hashed IP per hour and 60 site-wide, stored via the service client (anon has no insert policy). Messages appear in `/admin/messages`; if `CONTACT_NOTIFY_EMAIL` and Resend are set, an alert email is sent too.
- **News** posts get `published_at` stamped the first time they're published.
- **Find a team** (`/find-a-team`): sign-ups go to `participants` (private; email kept only to relay messages) and, unless "register only" is ticked, a `team_seekers` post that is public only once staff approve it. Contact is either "through the club" (`seeker_messages`, forwarded by email when Resend is set up, otherwise from the admin inbox with a prepared mailto) or a public LinkedIn/Instagram handle. Emails and phone numbers are rejected both in the app and by a database CHECK. Each post gets a private removal link; only a SHA-256 hash is stored, in `seeker_tokens`, which has no API grants at all. Admins can close the board per season (`seasons.team_board_open`). Rejected and removed posts are purged after 30 days.
- **Public data errors are rethrown, not swallowed** (`src/lib/data/public.ts`): a Supabase outage during a build fails the build, and during ISR revalidation Next keeps serving the last good page instead of caching an empty one.
- **Public forms** submit through `keepValues()` (`src/lib/forms.ts`) so React 19 doesn't clear what people typed when validation fails.
- **Writes** go through server actions using the signed-in user's client, so RLS and the audit trigger see the real user. The service-role client is only used for user management (invites, removal) and the export.
- **Invites** generate a one-time link (`generateLink`). If `RESEND_API_KEY` + `EMAIL_FROM` are set, it's emailed; otherwise the admin copies it from the Users page.
- **Public pages** are static with `revalidate = 3600`; every admin write calls `revalidatePath("/", "layout")` so changes appear immediately.
- **Admin-only text** (labels, help text) lives with the admin code and isn't in the i18n dictionary yet; public strings are.

## Languages (English + Arabic)

- English is served at the root (`/events`) and Arabic under `/ar` (`/ar/events`). `src/middleware.ts` rewrites unprefixed paths to the internal `/en/...` route and redirects `/en/...` to the clean URL.
- The public UI is translated in `src/lib/i18n/dictionaries/ar.ts` (typed against English, so a missing key fails the type check). Content typed by admins is shown as written; user content gets `dir="auto"` so Arabic text renders right-to-left on the English site too.
- Pages read the locale with `langFrom(params)` and pass `lang` to components; internal links go through `localePath(lang, path)`. Server actions read a hidden `lang` field so validation messages match the page.
- Arabic uses Alexandria (headings) and IBM Plex Sans Arabic (text), with letter-spacing disabled (it breaks Arabic joins). Layout uses logical properties throughout, and arrow icons mirror in RTL.
- To add another language: add a dictionary, list it in `locales`, set its direction, and extend the middleware prefix check.

## Analytics

Umami (cookieless, no personal data, honours Do Not Track) loads on public pages only when `NEXT_PUBLIC_UMAMI_WEBSITE_ID` is set. The admin is never tracked.

## Supabase setup

1. Create a project at [supabase.com](https://supabase.com) (region: Frankfurt `eu-central-1` is closest to Egypt).
2. Link and push the schema:
   ```
   npx supabase login
   npx supabase link --project-ref <ref>
   npx supabase db push
   npx supabase db execute -f supabase/seed.sql   # or paste seed.sql into the SQL editor once
   ```
3. Configure Authentication:
   - **Sign In / Providers:** turn off "Allow new users to sign up". Admins invite people.
   - **URL Configuration:** set the Site URL to the production URL, and add `<site>/admin/auth/callback` to Redirect URLs.
   - **SMTP:** use Resend (`smtp.resend.com`, port 465, user `resend`, password = Resend API key) so invite emails aren't rate-limited.
4. Applying later migrations: the dev network for this project blocks direct Postgres connections, so new files in `supabase/migrations` are pasted into the SQL Editor in order. Where the network allows it, `npx supabase db push` does the same.
5. Under Authentication → Providers → Email, set the email OTP expiry to 86400 seconds so invite links last a day.
6. Under Database → Extensions, check that `pg_cron` is enabled. If it wasn't enabled when you ran the migration, run the `cron.schedule` line from the migration again.
7. Generate types (optional; `src/lib/types.ts` is maintained by hand): `npx supabase gen types typescript --linked > src/lib/database.types.ts`.

## Deploy (Vercel)

Live at **https://hult-prize-zewail-city.vercel.app** (Vercel project `hult-prize-zewail-city`).

Import the repo and set the variables from `.env.example` (set `NEXT_PUBLIC_SITE_URL` to the production URL, and add it plus `/admin/auth/callback` in Supabase → Authentication → URL Configuration). `vercel.json` pins functions to Frankfurt (`fra1`), next to the database, and schedules a daily cron to `/api/keepalive` so the free Supabase project never pauses (set `CRON_SECRET`). Public pages are statically rendered and revalidated after admin edits.

Deploy from the command line with `npx vercel deploy --prod --token <token>`. Vercel refuses Next.js versions with known vulnerabilities, so keep `next` on the latest patch of its minor version.

Guides for the club: [docs/ADMIN-GUIDE.md](docs/ADMIN-GUIDE.md) (day-to-day admin) and [docs/HANDOVER.md](docs/HANDOVER.md) (new season and handing over access).

## Design tokens

These are defined in `src/app/globals.css` and available as Tailwind colours:
`magenta #D81B7A`, `indigo #2A2663`, `pink #FF7AB8` (small accents only), `lavender #F6F5FA`, `ink #1C1B2E`, `white`.

- **Fonts:** Bricolage Grotesque (`font-display`) and Figtree (body), loaded with `next/font`.
- **Building blocks:** `.btn` (presses down on click), `.sticker` (ink outline and hard offset shadow), `.stamp`, `<Squiggle>`.
- **RTL readiness:** use logical properties and utilities (`ms-*`, `ps-*`, `start-*`, `text-start`), never left/right.
