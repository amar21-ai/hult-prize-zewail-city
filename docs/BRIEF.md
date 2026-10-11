# Hult Prize at Zewail City: Website and Admin Panel

## Instructions for Claude Code (read this first)

You are building a full website plus an admin panel for **Hult Prize at Zewail City**, the official student competition club at Zewail City of Science and Technology (Egypt). The club runs a yearly season: orientation, recruitment, open sessions, team sessions, pitch clinics, and a campus competition. This site is the club's home and archive. Non-technical student admins must run all content from a UI, with no code and no database access.

How to work:

1. Read this whole file.
2. Reply with a short build plan (architecture, data model, page list, phase breakdown) and wait for my "go".
3. After that, work phase by phase without asking me questions unless you are truly blocked. Ask me only about hosting/domain and the Supabase keys.

---

## Stack

- Next.js (App Router, TypeScript) + Tailwind CSS.
- Supabase for Postgres, Auth, and Storage. Migrations live in `/supabase/migrations`, seeds in `/supabase/seed.sql`, types are generated. Row Level Security on every table.
- Deploy target: Vercel (static/ISR for public pages). Keep everything configurable by environment variables, with `.env.example` included.
- No heavy UI kits. Build the components ourselves so the design stays distinctive.
- English at launch, but i18n-ready: all UI strings in a dictionary file, CSS logical properties (`margin-inline`, `padding-inline`, `text-align: start`) everywhere, and a `dir` attribute on `<html>`, so Arabic/RTL can be added later without a rewrite.

## Core concept: Seasons

Everything belongs to a Season (for example "2026/27"). The site shows the current season by default and has a season switcher / archive. Next year's board must be able to create a new season without deleting anything.

## Data model

Adjust sensibly, but keep the ideas.

- **seasons**: name, slug, is_current, start_date, end_date
- **season_stats**: season_id, registered_count, attended_any_session_count, teams_formed_count, finalists_count, regionals_team_count (manually entered numbers for the funnel)
- **events**: season_id, type (orientation | open_session | team_session | pitch_clinic | competition_day | workshop | other), title, slug, date, location, summary, points_covered (ordered list), attendee_count, registrations_count, feedback_score (optional), schools_represented (optional), cover_image, status (draft | published), academy_session_id (optional), soft-delete field. **One flexible event model serves every event type, including the competition day.**
- **event_images**: event_id, image path, alt text, caption, sort order
- **people_directory** (speakers, mentors, judges): name, title/headline, short bio, photo, link
- **event_people**: event_id, person_id, role (speaker | mentor | judge | host)
- **academy_sessions**: season_id, track (open | team), number, title, content, deliverable (team track), linked event (optional), slides/recording URL (optional)
- **startups**: season_id, name, slug, tagline, problem, solution, description, stage, schools, member names (comma list), logo, images, links, status (draft | published), show_publicly (consent flag, default false)
- **competition_results**: event_id (competition day), startup_id, placement, award text, judges' note (optional)
- **committees**: season_id, name, description, requirements text, sort order
- **board_members**: season_id, committee_id (nullable for director/deputy), name, role title, photo, short bio, is_lead, sort order
- **sponsors**: season_id, name, logo, tier, website, sort order
- **announcements**: title, body (markdown), published_at, status
- **faqs**: question, answer, sort order
- **pages**: slug, title, content blocks (for About the Competition and similar, editable from admin)
- **site_settings**: social links, contact email, hero text, footer text
- **profiles**: user id, display name, role (admin | editor)
- **audit_log**: who, what, table, record, when
- Phase 3 only: **participants** and **team_seekers** (see Phases)

Rules:

- No attendee names are ever stored or shown on events, only counts.
- Startups and photos are public only when the consent flag is on.

## Public pages

1. **Home**: bold hero, current-season impact numbers in giant type (events held, total attendees, schools represented, and the funnel: registered -> attended -> teams formed -> finalists -> regionals), next upcoming event, latest announcements, featured startups, sponsors strip.
2. **About the competition**: editable page. Seed it only with these facts: Hult Prize is the world's largest student social entrepreneurship competition; university student teams build scalable, sustainable social enterprises to solve pressing social issues; the winning team receives US$1M in funding. Stage-by-stage details are filled in by the admins later. Never render an empty section.
3. **Academy**: the open track (4 sessions) and team track (8 sessions) with each session's content and deliverable. Each links to its event page when one exists.
4. **Events**: filterable list (by type, season) and event detail pages with gallery, summary, points covered, speakers, attendee count and stats.
5. **Startups**: grid, then detail pages with images and full details. Only published and publicly consented startups appear.
6. **Competition** (per season): hidden until published, then shows the competition-day event, finalists, results, judges, and gallery.
7. **Team**: board members as cards grouped by committee with roles. Do NOT build a drawn org chart. Cards are enough and easier to keep updated.
8. **Mentors and speakers** directory.
9. **Sponsors and partners.**
10. **News/announcements.**
11. **FAQ and Contact** (simple contact form with honeypot spam protection and rate limiting, delivered to the admin panel).
12. **Season archive / switcher.**

## Admin panel (`/admin`, login required)

Goal: a student with zero coding experience can add an event in under 3 minutes.

- **Dashboard**: counts, drafts waiting, recent edits, quick-add buttons.
- Full create / edit / delete for every content type above, using friendly forms with inline validation, clear labels, and helper text.
- **Draft and Publish** toggle everywhere, with a preview before publishing.
- **Image upload**: drag-and-drop, multiple files, client-side resize and compression to WebP (max 2000px on the long side), a required alt text field, drag-to-reorder, and a cover image picker.
- **Add Event flow**: pick type, fill title/date/place/summary, add "points covered" as a reorderable list, attach speakers (or create a new person inline), upload images, enter attendee count and optional stats, then Save as draft or Publish.
- **Duplicate** button for events and sessions.
- **Soft delete** with a 30-day restore from a "Trash" page. Hard delete only for admins.
- **Roles**: admin (everything, plus managing users, seasons, settings) and editor (create and edit content, cannot delete others' work, change settings, or manage users). Invite users by email. Always keep at least two admins, so the UI warns if only one remains.
- **Audit log** page showing who changed what and when.
- **Export**: one button that downloads all data as JSON and CSV for backup.
- **New Season wizard**: creates a season and optionally copies committees and academy structure.
- **Mobile friendly**, because admins will upload photos from their phones right after events.

## Design (very important)

Overall: clean white base. It must feel designed by a person, never AI-generated.

- **Palette (tight)**: magenta `#D81B7A` (main accent), deep indigo `#2A2663` (contrast blocks, headings), light pink `#FF7AB8` (small accent only), lavender `#F6F5FA` (surfaces), ink `#1C1B2E` (text), white. Define as CSS variables / Tailwind tokens.
- **Fonts**: Bricolage Grotesque for headings (with a solid fallback stack) and Figtree for body. Do not use Inter or system defaults as the visible identity.
- **Style**: poster/sticker personality. Thick ink outlines, hard offset shadows (magenta or indigo, no soft blurry shadows), chunky buttons that physically press down on click, oversized type and numbers, a few cards at slight angles, stamp-style labels (for example "SEASON 2026/27", "NEXT UP"), a wobbly hand-drawn underline motif. Keep layouts asymmetric and varied, not a grid of identical cards.
- **Real photography is the hero.** Event covers are big, cropped confidently, and shown in different sizes across a page. Design strong empty states so the site still looks good with little content early on.
- **Avoid**: purple-to-blue gradients, glassmorphism, soft gray drop shadows on identical rounded cards, emoji as icons, centered-everything layouts, generic hero text like "Empowering the next generation", and stock dashboard looks. Use a small custom inline SVG icon set instead.
- **Motion**: quick and purposeful (under 250ms), respecting `prefers-reduced-motion`. No slow reveals.
- **Admin panel**: same brand but calmer and more spacious. Clarity beats decoration there.
- **Accessibility**: WCAG AA contrast, visible focus states, 44px minimum touch targets, alt text required for images.
- **Mobile first.** Most visitors arrive from Facebook or Instagram in-app browsers on phones. Must look right at 390px, 768px, and 1440px.
- **Performance**: `next/image`, lazy loading, mobile Lighthouse performance 90+.

## Security and privacy

- RLS on every table: anonymous visitors can only read published, non-deleted, consented content. Editors and admins write through authenticated policies. Never expose the service-role key to the client.
- Storage buckets: public read for published images, authenticated write.
- Content bodies are plain text or markdown, sanitized. No raw HTML injection.
- Forms: honeypot field, rate limiting, server-side validation.
- Never display personal contact details publicly unless the person explicitly consented in the form.

## Content rules

- Do not invent facts, names, statistics, or events. Seed ONLY: the current season, the six committees (Deputy Campus Director's area, Startup Coordination, Judges & Mentors Relations, Media & Content, Fundraising & Partnerships, Events & Logistics) as structure with empty descriptions, and the 12 academy sessions below.
- Sections with no content are hidden from the public site.

### Seed academy sessions

**Open track (everyone)**

1. Entrepreneurial Mindset: how founders think; why entrepreneurship matters; from idea to opportunity
2. What is Innovation: innovation versus invention; where ideas come from; innovation in science and deep tech
3. Ideation Bootcamp: hands-on idea generation, teams form around problems in one energetic session
4. Navigating the Ecosystem: competitions, incubators, accelerators, funding, what exists and how to access it

**Team track (formed teams), with deliverables**

| # | Session | Deliverable |
|---|---------|-------------|
| 1 | Problem discovery & validation | A validated problem statement |
| 2 | Business Model Canvas | A complete first business model |
| 3 | Customer discovery & evidence | Tested assumptions; real customer input |
| 4 | Value proposition | A sharpened, testable offer |
| 5 | Financials & viability | A basic financial model |
| 6 | Go-to-market | A customer-acquisition plan |
| 7 | Impact & SDG framing | An impact case |
| 8 | Storytelling & pitch craft | A rehearsed pitch and deck |

## Phases

Finish, test, and commit each phase before starting the next.

- **Phase 0**: project scaffold, design tokens, Supabase schema + RLS + migrations, auth, roles, deploy-ready skeleton.
- **Phase 1 (MVP)**: Seasons, Events (with images, speakers, stats), Academy, Team/committees, About page, Home with impact numbers, People directory, and the admin for all of these (draft/publish, image upload, trash, audit log, export, roles).
- **Phase 2**: Startups, Competition section with results, Sponsors, News, FAQ, Contact form, general gallery.
- **Phase 3**: "Find a team" board and registration. Participants submit name, school, interests, and what they are looking for, and choose how to be contacted. Required consent checkbox. Admins approve each post before it appears. No public emails or phone numbers.
- **Phase 4**: Arabic + RTL, privacy-friendly analytics, final polish.

## Testing and delivery

- Test the key flows with Playwright: admin login, add event with images, publish, see it on the public site, draft hidden from the public, editor cannot delete or manage users.
- Test RLS directly: anonymous users cannot read drafts, non-consented startups, or write anything.
- Check layouts at 390px, 768px, and 1440px, and run Lighthouse on mobile.
- Deliver: clean repo with one commit per phase, `.env.example`, a README for developers, and `docs/ADMIN-GUIDE.md` written for non-technical students (how to log in, add an event, upload photos, publish, invite another admin, restore from trash, export a backup), plus `docs/HANDOVER.md` for next year's board (how to create a new season and transfer admin access).
- Fix everything broken before reporting a phase as done. Report briefly what was built and what is left.
