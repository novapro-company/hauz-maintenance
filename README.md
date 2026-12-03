# Hauz Maintenance

Internal web app for Hauz Management to track maintenance across our Gold Coast properties.
Staff log issues, see them on each property's floor plan, assign a contractor, and move each
task through **Open → Scheduled → Done**.

Built with Next.js (App Router) + TypeScript + Tailwind, Drizzle ORM, and Supabase
(Postgres, staff logins, file storage).

## Run it locally (no setup)

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no `DATABASE_URL`, the app uses an embedded Postgres (PGlite)
in `./.data`, creates the tables and loads sample properties, contractors, equipment and tasks.
There is no login in this mode; you're "Dev user". Delete `./.data` to start over.

## How it works

The app is laid out like Apple Mail, so you never leave the screen you're on:

| Column | What's there |
| --- | --- |
| **Folders** (left) | Open, Scheduled, Done, All properties, each property with its open count, and Contractors. The sidebar button collapses it to icons (remembered per browser); it collapses on its own below 1280px wide |
| **List** (middle) | The folder's tasks like email previews, grouped by date (Today, Yesterday, Previous 7 days… or Overdue, Tomorrow, Next 7 days for Scheduled). A property folder lists its Open, Scheduled and Done tasks plus "Floor plan and equipment" |
| **Detail** (right) | The full task: status, where it is on the floor plan (other dots open those tasks here), contractor with Call / Email, dates, cost, trade, photos and PDFs, notes. For a property, the large floor plan with stats, equipment and charts. Also equipment and contractor details |

Everything is in the URL (`/?f=open&task=…`, `/?f=property&pid=…`, `/?f=contractors&c=…`), so Back
works and links can be shared. On a phone the columns stack: Folders, then List, then Detail, and
you can swipe a task left to mark it Scheduled or Done.

Shortcuts: **N** logs an issue, **⌘K / Ctrl+K** searches tasks, properties and contractors.

## Rules

- Marking a task that's linked to equipment as **Done** adds it to that item's repair history
  and sets `next_service_on = completed date + service_months` (`src/lib/rules.ts`).
- A daily job (`GET /api/cron/service-due`) creates a **"Service due: …"** task 14 days before an
  item's `next_service_on`, unless the item already has an unfinished service task. It runs from
  Vercel Cron at 20:00 UTC (6am Gold Coast time), see `vercel.json`.
- Setting a "Scheduled for" date on an Open task moves it to Scheduled.

## Deploy with Supabase + Vercel

1. **Create a Supabase project.**
2. **Database:** copy the *Transaction pooler* connection string (Project settings → Database)
   into `DATABASE_URL`, then:
   ```bash
   cp .env.example .env.local   # fill in the values
   npm run db:migrate           # creates the tables (and turns on RLS so the public API can't read them)
   npm run db:seed              # optional: sample data, only if the database is empty
   ```
3. **Staff logins:** in Authentication → Providers keep Email on and **turn off "Allow new users to
   sign up"**. Add each staff member under Authentication → Users (invite or create with a
   password). To show a friendly name instead of the email prefix, set `name` in the user's
   metadata.
4. **File storage:** create a **public** bucket named `hauz-files` (or set `SUPABASE_BUCKET`).
   Photos, quotes, invoices and floor plans are uploaded server-side with the service role key.
5. **Vercel:** import the repo and set the env vars from `.env.example`:
   `DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET`, `CRON_SECRET` (any long random string).

As soon as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set, every page
requires a signed-in staff member.

## Project layout

```
src/app/(app)/          pages (Tasks, Properties, Property detail, Task detail, Contractors)
src/app/actions/        server actions (create / update tasks, properties, contractors, equipment)
src/app/api/cron/       daily "Service due" job
src/components/         UI: modals, floor plan, stats band, status tags
src/db/                 Drizzle schema, connection (Postgres or embedded PGlite), sample data
src/lib/                queries, rules, dates (Australia/Brisbane), storage, auth
drizzle/                SQL migrations
```

Schema changes: edit `src/db/schema.ts`, run `npm run db:generate`, commit the new migration,
then `npm run db:migrate` against Supabase. The local embedded database applies migrations itself.

## Not in this version

Hostaway reservations and calendar, email automation to contractors, contractor logins, intake
from guest messages / WhatsApp / Slack with de-duplication.
