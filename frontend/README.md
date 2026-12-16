# WargaFinance AI — Web App

The web client of [WargaFinance AI](../README.md): a chat-first bookkeeping tool
for Indonesian UMKM (small shop owners). Type a transaction in plain, everyday
language and an AI assistant records it as a structured entry — no forms, no
accounting jargon.

## Features

- **Landing page** — 8-section marketing page (hero, social proof, how-it-works,
  dashboard preview, education curriculum, testimonials, pricing transparency,
  final CTA) shown to logged-out visitors.
- **Auth** — client-side login/register (`/login`, `/register`); accounts are
  stored in the browser's `localStorage`, no backend user database.
- **Chat AI assistant** (`features/chat/`) — the core workflow: free-text message
  → AI-parsed transaction (type, amount, category, date) → saved and confirmed
  with a friendly reply.
- **Dashboard / Analitik Holistik** (`features/dashboard/`) — income/expense
  metrics, category breakdown chart, daily profit-target progress, and a
  chronological transaction history grouped by date.
- **Pojok Edukasi** (`features/education/`) — free business-literacy modules
  (pricing/HPP, basic financial literacy, business licensing) with quizzes and
  a completion streak.
- **Dark / light theme** toggle, persisted per session.

## Tech stack

- [Next.js 15](https://nextjs.org/) (App Router) + React 19 + TypeScript
- [Tailwind CSS v4](https://tailwindcss.com/)
- [`@google/genai`](https://www.npmjs.com/package/@google/genai) — Gemini API
  client, model `gemini-2.5-flash-lite`
- `recharts` / `d3` — dashboard charts
- `motion` — animations, `lucide-react` — icons
- Custom Node HTTP server (`server.ts`) instead of the default Next.js server,
  for Cloud Run compatibility

## Project structure

```
frontend/
├── app/
│   ├── page.tsx           # landing page (logged out) / workspace (logged in)
│   ├── layout.tsx
│   ├── login/page.tsx
│   ├── register/page.tsx
│   └── api/chat/route.ts  # AI parsing endpoint (see below)
├── features/
│   ├── chat/               # ChatInterface.tsx, chatStore.ts (pub-sub state + localStorage)
│   ├── dashboard/           # DashboardUI.tsx
│   └── education/           # EducationList.tsx
├── server.ts                # custom server entrypoint (Cloud Run-ready)
└── next.config.ts
```

## Getting started

**Prerequisites:** Node.js

```bash
npm install
cp .env.example .env.local   # then fill in GEMINI_API_KEY
npm run dev                  # http://localhost:3000
```

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | Optional | Gemini API key used by `/api/chat`. If unset (or the Gemini call fails), the endpoint transparently falls back to a deterministic local text parser, so the app stays functional without a key. |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional | Supabase project URL. Leave empty for local-only/demo mode (`education.json` + local data). |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Optional | Supabase publishable (`anon`) key. Never put the `service_role` key here or anywhere in `frontend/`. |

## Supabase

The backend schema and Row-Level Security (RLS) policies live in [`../supabase/`](../supabase/).

### Environment variables

- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `frontend/.env.local` configure the Next.js app (leave empty to run in local-only mode).
- `SUPABASE_SERVICE_ROLE_KEY` is only for local maintenance scripts such as `scripts/rls-check.mjs`. Never expose it in `frontend/` or any `NEXT_PUBLIC_*` variable.

### Applying migrations

A maintainer applies SQL migrations from the repository root against the linked Supabase project (never automated in CI or run by agents):

```bash
supabase link --project-ref <project-ref>
supabase db push
```

### Checking RLS policies

To verify RLS policies and triggers against the dev Supabase project, set `SUPABASE_URL` (or `NEXT_PUBLIC_SUPABASE_URL`), `SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`), and `SUPABASE_SERVICE_ROLE_KEY` in your shell or `frontend/.env.local`, then run from the repository root:

```bash
node scripts/rls-check.mjs
```

The script creates temporary test users, runs allow/deny checks, prints a pass/fail table, and deletes the temporary users when finished.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the dev server on port 3000 |
| `npm run build` | Production build (`next build`) |
| `npm run start` | Run the production server (`node server.ts`) — run after `build` |
| `npm run lint` | Lint with `next lint` |

## API reference

### `POST /api/chat`

Used by both this web app and the Flutter mobile app to turn a free-text
transaction message into structured data.

**Request**
```json
{ "message": "laku 12 porsi 20rb", "history": [] }
```

**Response**
```json
{
  "deskripsi": "Penjualan 12 porsi",
  "nominal": 20000,
  "tipe": "pemasukan",
  "kategori": "penjualan",
  "tanggal": "2026-07-14",
  "reply": "Mantap jiwa! Penjualan sebesar Rp 20.000 berhasil dicatatkan..."
}
```

`tipe` is `"pemasukan"` (income) or `"pengeluaran"` (expense). See
[`app/api/chat/route.ts`](app/api/chat/route.ts) for the full category list and
parsing rules, including the local fallback parser used when Gemini is
unavailable.

## Deployment

The app ships with a custom server (`server.ts`) instead of `next start`, so it
can bind to `0.0.0.0` and respect the `PORT` environment variable — making it
deployable to Google Cloud Run out of the box:

```bash
npm run build
npm run start
```

Set `GEMINI_API_KEY` as a secret/env var on whichever platform you deploy to.

## Notes

- There is no backend database — transactions and user accounts live in the
  browser's `localStorage`. This is intentional for the web client; the
  Flutter app (see [`../flutter/`](../flutter/)) instead persists to a local
  SQLite database and only calls this app's `/api/chat` for AI parsing.
