# Glow & Grins — Clinic Management

Premium aesthetic clinic management for **Glow & Grins**.

Built with **Next.js**, **Tailwind CSS**, and a swappable data layer (**Supabase** or labeled **sample data**).

## Features

- **Reception** — patient form, procedure + doctor, inventory products, live total with discount, save & print receipt, auto stock decrease
- **Admin** — records with date filters & search, stats, manage procedures, upload rate-list PDF, manage doctors (creates doctor login), inventory
- **Doctor** — sees only their own patients, date filter

## Quick start (sample data)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Without Supabase env vars, the app runs in **Sample data mode** (banner shown). Data persists in `.data/sample-db.json`.

| Portal    | Username   | Password      |
|-----------|------------|---------------|
| Admin     | `admin`    | `admin123`    |
| Reception | `reception`| `reception123`|
| Doctor    | `drsara`   | `doctor123`   |

## Supabase setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the SQL editor (RLS enabled; no anon policies).
3. Copy `.env.example` → `.env.local` and fill:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...   # server only — never ship to the browser
SESSION_SECRET=a-long-random-secret-at-least-32-chars
```

4. Seed users & starter catalog:

```bash
node --env-file=.env.local scripts/seed-supabase.mjs
```

5. `npm run dev`

All DB access goes through `src/lib/db/` (facade). Swap providers later without rewriting UI.

## Security notes

- Passwords are **bcrypt-hashed**; verified only on the server.
- Sessions are **httpOnly signed cookies**.
- Supabase **service role** is server-only; RLS is on; password hashes are never queried from the client.
- No bulk delete/reinsert from the browser.

## Scripts

```bash
npm run dev
npm run build
npm run start
npm run lint
```
