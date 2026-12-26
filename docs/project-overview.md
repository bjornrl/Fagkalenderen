# Fagkalenderen: project overview and technical setup

A brief for anyone (person or AI agent) who needs to understand, maintain or rebuild this project.
The site's UI text and most docs are in Norwegian; code comments are in English.

## What it is

Fagkalenderen ("the professional calendar") is an independent, public overview of professional events in
Oslo: breakfast meetings, talks, seminars, debates, meetups, workshops, courses, conferences and festivals
with a professional programme. It is not for concerts, sales webinars or internal meetings.

- Live site: https://fagkalenderen.netlify.app
- Visitors can browse and filter events, save events in their browser, see the list of sources
  (organisers), and suggest new events.
- A weekly summary goes to a shared Google Chat space. Admin notes and failure alerts go to a separate,
  private Google Chat space.
- Data is kept fresh by: a script for importing batches found by a search agent, daily AI review of
  visitor suggestions, and a weekly AI re-check of every upcoming event.

## Architecture at a glance

```
Browser (React SPA on Netlify)
  ├─ reads events + sources ──────────► Supabase Postgres (public read via RLS)
  │   falls back to src/data/*.ts if Supabase is not configured or fails
  └─ inserts suggestions ─────────────► public.suggestions (insert-only for anon)

pg_cron (in Supabase) ──► pg_net HTTP POST ──► Supabase Edge Functions (Deno)
  05:00 UTC daily    recheck-events      → Claude API, events table, admin Chat space
  06:00 UTC daily    review-suggestions  → Claude API, events/sources, admin Chat space
  07:00 UTC Mondays  weekly-digest       → shared Chat space
  hh:15 hourly       check_health()      → admin Chat space (only when something failed)
```

## Stack

| Part | Choice |
|---|---|
| Frontend | React 19, TypeScript 6, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`) |
| Hosting | Netlify (`netlify.toml`: `npm run build`, publish `dist`, Node 22) |
| Database | Supabase Postgres, project `fagkalenderen`, region eu-north-1 |
| Backend jobs | Supabase Edge Functions (Deno) + `pg_cron` + `pg_net` |
| AI | Anthropic Claude API (`claude-opus-5-5`) in `review-suggestions` and `recheck-events` |
| Notifications | Google Chat incoming webhooks |
| Scripts | Node (TypeScript run directly by Node): `scripts/` |

There are no automated tests. `npm run build` runs `tsc -b` and is the main check.

## Repository layout

```
src/
  main.tsx, App.tsx          entry; App switches view by URL hash
  types.ts                   domain types + fixed lists: SUBJECTS, AREAS, KINDS (see "Conventions")
  data/events.ts, sources.ts bundled fallback data (also the source for supabase/seed.sql)
  data/remote.ts             loads from Supabase and maps snake_case rows to CalendarEvent
  data/index.ts              resolves events against sources
  hooks/useCalendarData.ts   remote-first, fallback to bundled data
  hooks/useHashView.ts       views: #utforsk (explore, default), #lagret (saved), #kilder (sources), #foresla (suggest)
  hooks/useFilters.ts        search, when (all/this week/next week/month/30 days/weekend), day, time slot,
                             area, kind, subject, free-only
  hooks/useSaved.ts          saved events in localStorage
  lib/                       supabase client, dates, filters, storage helpers
  components/                Header, FilterBar, SubjectPills, EventList, EventCard, SourcesView,
                             SuggestView, PageIntro, Notice, Footer
  index.css                  colour tokens via CSS light-dark(), mapped into Tailwind with @theme inline;
                             :root[data-theme] forces light/dark
scripts/
  generate-seed.ts           npm run seed: writes supabase/seed.sql from src/data
  import-events.ts           npm run import -- file.json: validates agent JSON, writes SQL to supabase/imports/
docs/
  agent-instruksjoner.md     instructions for an external search agent that finds events and returns JSON
supabase/
  migrations/                full schema history (apply in order)
  functions/                 edge functions (one index.ts each)
  seed.sql                   initial data
Fagkalenderen.html           the original single-file prototype, kept for reference
```

## Database (public schema)

All tables have row level security on. Edge functions use the service role, which bypasses RLS.

- **sources**: `key` (pk, short lowercase id), `name`, `field`, `url`, `channel`. Public read.
- **events**: `id`, `title`, `source_key` → sources, `organizer` (null = source name), `date`, `end_date`,
  `start_time`, `end_time` (Oslo local time), `venue` ('' = not stated), `area` (checked list),
  `subjects text[]` (≥1), `kind`, `price` (0 = free, null = unknown), `members_only`, `description`,
  `url` (unique; used as the natural key on import), `registration_deadline`, `limited_seats`
  (may sell out, set by hand), `major` (big event worth planning for), `status`
  (`active` / `needs_check` / `cancelled`), `last_checked_at`, `check_failures`, `page_hash`, `check_note`.
  Public read only where `status <> 'cancelled'`.
- **suggestions**: visitor links. Anonymous users may only insert `url` and `comment`; a trigger caps
  inserts at 30 per hour. `status`: pending, accepted, source_added, rejected, needs_review, error.
- **digest_previews**: events already listed ahead of time in the weekly digest (see below).
- **job_requests**: pg_net request id for every scheduled function call, used by the health check.
- **alerts_sent**: which failures have been alerted, so each is reported once.

SQL functions (security definer, not callable by anon): `check_digest_secret`, `send_weekly_digest(dry)`,
`review_suggestions()`, `recheck_events()`, `notify_admin(message)`, `track_request`, `check_health()`.

## Edge functions

All are called by pg_cron through a SQL wrapper that sends the header `x-digest-secret`. The function
checks it against a random secret stored in Supabase Vault (`weekly_digest_secret`) via
`check_digest_secret`. JWT verification is off; this shared secret is the auth. When a function fails it
alerts the admin itself and answers `"alerted": true` so the health check doesn't alert twice.

- **weekly-digest**: Mondays. Sections: *Denne uka* (this week), *Påmeldingsfrist snart* (registration
  deadlines in the next 14 days), *Kan bli utsolgt* (`limited_seats`, within 60 days), *Store arrangementer*
  (`major`, within 180 days, max 8). An event appears in only one of the last three sections. Events in the
  two look-ahead sections are listed **once**: after a successful send they are stored in
  `digest_previews` and skipped in later look-ahead sections; they reappear only under *Denne uka*
  (or deadlines). `?dry=1` returns the text and the would-be previews without posting or recording.
- **review-suggestions**: daily. For each pending suggestion: fetch the page, ask Claude whether it is a
  relevant Oslo event, an organiser's event list, or irrelevant; validate the answer with the same rules
  as the import script; add the event or source, or mark `needs_review`. Summary to the admin space.
- **recheck-events**: daily, within a 90 s time budget, takes the events checked longest ago (not within
  7 days). Unchanged page hash → no model call. Otherwise Claude compares page and stored event.
  Cancelled → hidden; changed / not found / link broken twice → `needs_check`; extra info → note only.
  Nothing is corrected automatically; findings go to the admin space.
- **admin-notify**: posts a text to the admin space (used by `notify_admin`).

Health check (`check_health`, hourly at :15): reports failed cron runs and function calls that timed out,
errored or returned HTTP ≥ 300. pg_net keeps responses about 6 hours, so it must run more often than that.

## Secrets and configuration (names only)

- Netlify env: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (see `.env.example`; locally in `.env.local`).
- Supabase Edge Function secrets: `GOOGLE_CHAT_WEBHOOK` (shared space), `GOOGLE_CHAT_ADMIN_WEBHOOK`
  (private admin space), `ANTHROPIC_API_KEY`.
- Supabase Vault: `weekly_digest_secret` (created by a migration; never leaves the database).
- The SQL wrappers contain the project's functions URL (`https://<project-ref>.supabase.co/functions/v1/...`);
  change it when rebuilding in a new project.

## Rebuilding from scratch

1. Create a Supabase project. Enable `pg_cron` and `pg_net` (the migrations do this).
2. Apply `supabase/migrations/*.sql` in filename order, after replacing the project ref in the URLs inside
   the `send_weekly_digest`, `review_suggestions`, `recheck_events` and `notify_admin` wrappers.
3. Load `supabase/seed.sql` (regenerate with `npm run seed` if `src/data` changed).
4. Set the three Edge Function secrets, then deploy the four functions from `supabase/functions/` with
   JWT verification off.
5. Test: `select public.send_weekly_digest(dry => true);` then read the reply in `net._http_response`.
6. Create the Netlify site from the repo, set the two `VITE_` variables, deploy.
7. To add events in bulk: give `docs/agent-instruksjoner.md` to a search agent, save its JSON,
   run `npm run import -- funn.json`, run the generated SQL in the Supabase SQL editor.

## Conventions and gotchas

- Dates are handled as `YYYY-MM-DD` strings in Europe/Oslo time; cron times are UTC.
- The lists of subjects, areas and kinds exist in `src/types.ts` and in the edge functions' and import
  script's validation; areas are also a DB check constraint. Change them in all places together.
- Write UI text in Norwegian (bokmål).
- Secrets and webhook URLs are redacted from any error message sent to Chat.
- Admin-only information never goes to the shared Chat space.
