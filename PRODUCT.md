# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Mobile web on a budget Android phone is the primary usage reality; desktop is secondary. A separate Flutter (Android) client lives in `flutter/` and must be able to adopt the same design language (see Capabilities and Constraints).

## Users

**Primary:** the warung owner themself: a micro-business owner (warung, street food / kuliner kaki lima, small home-based shop), roughly 30 to 60 years old, using a budget Android phone. They record money in and out in short bursts between serving customers, and do a fuller tally at closing time at night. They are not accountants and do not want to learn bookkeeping vocabulary; they want to know whether today was worth it.

**Secondary (decided 2026-12-16, built 2026-12-16):** the **Pendamping**, someone the owner chooses to show their books to: a child or relative who helps with the bookkeeping, a UMKM mentor from the local office, or a bank officer during a KUR application. They only read what the owner explicitly shares and can leave notes and suggest lessons; they never change the cash book.

**Operator (decided 2026-12-16; lesson management built, CRM not built yet):** the **Admin**, who runs the platform: lesson content (Belajar) and CRM (owner profiles, support tickets, announcements, aggregate statistics). The Admin never sees the contents of anyone's cash book.

Lecturers/assessors and portfolio reviewers see the product because of its project status (see Evidence on Hand), but the design serves the owner, not them.

## Product Purpose

WargaFinance AI is a chat-first bookkeeping and business-literacy tool for Indonesian micro businesses (UMKM). The owner types what happened in everyday language ("laku 12 porsi 20rb", "beli gas 45 ribu"); an AI assistant turns it into a structured cash-book entry (type, amount, category, date). The workspace answers one question first: how much profit did I make today, against my own daily target. Free, built-in lessons teach the money skills that make that number better.

Success: an owner can record an entry in seconds without a form, trust that the entry is right (and fix it when it is not), and read today's profit at a glance at closing time.

## Positioning

Four confirmed differentiators, held together:

1. **Record by talking, not by form.** Type an entry the way you would tell a friend; the AI structures it. A deterministic local parser keeps recording possible when the AI is unavailable.
2. **Daily profit is the headline.** "Hari ini untung berapa, dibanding target?" leads the workspace, not totals, ratios, or charts.
3. **Free business education inside the same app.** HPP and pricing, basic financial literacy (separating shop money from personal money, prive), cash flow, and business licensing (NIB via OSS, halal self-declare), each with a worked warung case and a short quiz.
4. **The cash book stays on the phone.** The cash book lives in the browser's `localStorage` (the Flutter client uses on-device SQLite) and is never synced to a server. Only the text of a chat message is sent to the parsing endpoint. Today accounts are also local; with the planned roles (see Decisions) accounts, lessons, and CRM data move to a server, and cash-book data leaves the phone only when the owner explicitly shares a report with a Pendamping.

## Operating Context

- **When:** in short bursts between customers during service (one-handed, often greasy or wet hands, standing, bright or mixed light, noisy), and a longer sitting at closing time at night to check the day.
- **Device:** budget Android phone, small screen, modest CPU, sometimes patchy mobile data.
- **Rituals and materials the product replaces or sits next to:** the handwritten buku kas / notebook, nota and struk receipts, the cash drawer or tin, WhatsApp chats with suppliers and family, market shopping (kulakan) for bahan baku, paying gas (elpiji "gas melon"), listrik token, and stall rent.
- **Vocabulary the owner uses:** laku, terjual, kulakan, belanja, modal, untung, rugi, prive / ambil uang pribadi, gas melon, token listrik, sewa lapak.

## Capabilities and Constraints

**Confirmed capabilities (web, `frontend/`):**
- Logged-out landing page, Supabase Auth login/register (`/login`, `/register`) with role selection and role routing (`/`, `/pendamping`, `/admin`), and local demo mode ("Coba demo", seeded data under `budi@wargafinance.com`) replacing the local demo account.
- Workspace with three tabs, kept as the structure: **Catat** (record by text), **Buku Kas** (today's profit vs target, totals, category breakdown, history grouped by day, manual entry and filtering), **Belajar** (five modules with lessons, a worked case, and a quiz).
- `POST /api/chat` wraps Gemini (`gemini-2.5-flash-lite`) and falls back to a deterministic local parser; it also serves the Flutter client. The response carries `source: "ai" | "fallback"` so clients can tell which parser produced the entry.
- AI-parsed entries are saved immediately and can be corrected in the chat bubble with "Ubah" / "Batalkan" (see Decisions). Low-confidence results are shown as a draft that must be confirmed with "Simpan".
- Per-account storage (`wargafinance_<slot>::<email>`), edit and undo on entries, capital injection (`modal_masuk`) and personal withdrawal (`pribadi`/prive) counted as cash flow but excluded from profit.
- Transaction categories. Income: penjualan, keuntungan, modal_masuk, lain_lain. Expense: bahan_baku, operasional, pribadi, kerugian, lain_lain.

**Constraints:**
- Keep the existing Indonesian copy. Only jargon and fabricated claims are replaced, and each replacement is listed for approval before it ships.
- Keep the three-tab structure. The tab names are decided and already shipped in the web app: **Catat / Buku Kas / Belajar** (they replace "Obrolan Asisten AI / Analitik Holistik / Pojok Edukasi").
- The design must be portable to the Flutter app: semantic tokens that map onto Material `ThemeData` / `ColorScheme` / `TextTheme`, and no web-only technique as the core of the identity.
- No cloud sync of the cash book; do not design flows that imply one. The only server-side data is accounts and roles, lessons, CRM data, and report snapshots the owner chose to share (see Decisions).
- WargaFinance AI is a cash book, not a point-of-sale or inventory app: no per-item checkout, product catalog, change calculation, receipts, or stock tracking.

**Decisions:**
- **Theme: light only.** There is no dark theme and no theme toggle (web or Flutter). A dark theme is only added if a concrete use-scene calls for it (see DESIGN.md).
- **AI-parsed entries are saved immediately**, then correctable in the chat bubble with "Ubah" (edit) and "Batalkan" (undo). **Exception: a draft.** An entry is shown as a DRAFT that must be confirmed with "Simpan" before it counts in the ledger and totals when the result is low-confidence, defined as:
  1. it came from the deterministic fallback parser (the client-side offline fallback, or the server's fallback when Gemini is unavailable or failed; the server reports this as `source: "fallback"`), or
  2. its amount is an outlier: more than 10x the median amount of the user's existing entries of the same type (income or expense), and only when the user has at least 5 such entries.
  A draft can be edited ("Ubah", which saves it) or discarded, and the bubble says in plain words why it needs a check.
- Tab labels: Catat / Buku Kas / Belajar (see Constraints).
- **Roles (decided 2026-12-16; Pemilik, Pendamping and Admin lesson management built, Admin CRM not built yet): Pemilik, Pendamping, Admin.** Full spec in `.bayen/specs/roles.md`.
  - **Pemilik:** full control of their own cash book; decides whether, with whom, for which date range, and until when a report is shared, and can revoke it at any time.
  - **Pendamping:** reads only the report snapshots shared with them, leaves notes, suggests lessons. Never edits.
  - **Admin:** manages lessons (draft, check, publish, with source and last-checked date) and CRM (profiles, tickets, announcements, aggregate statistics). **No role, Admin included, can read the contents of a cash book** that was not shared with it.
  - Roles are sets of permissions, not hard-coded checks, so a role can be added later (e.g. a separate Reviewer) without code changes.
  - Karyawan/kasir and multi-branch roles were considered and rejected (see the cash-book-not-POS constraint).
- **Backend: Supabase (decided 2026-12-16).** Postgres with row-level security, Supabase Auth, a cloud project for development (no local Docker stack). The server never holds the cash book itself.

**Still undecided:**
- Email confirmation in production.
- Decided and applied (2026-12-15) for the lesson content in `frontend/content/education.json`: the jargon replacement list, see `.bayen/jargon-education.md`.

## Brand Commitments

- **Name:** WargaFinance AI.
- **Voice:** Indonesian, warm and colloquial, specific to warung life (kulakan, gas melon, bon jajan anak). Plain words over accounting or tech jargon ("Analitik Holistik", "Kabin Finansial", "Proporsional Struktur Kasir" are the kind of phrasing to retire).
- No logo, palette, or typeface is a binding commitment; the old dark teal/emerald look is gone and is not to be restored. The product is light only.

## Evidence on Hand

**Real and usable:**
- The working product itself: chat parsing, the cash book, the five education modules and their content (`frontend/features/education/EducationList.tsx`).
- Demo data for the demo account (seeded entries such as ayam geprek sales, minyak goreng purchases, stall rent in `frontend/features/chat/chatStore.ts`). It is demonstration data and must be labelled as an example wherever a visitor could take it as real.
- The open-source repository (Apache-2.0) and README.

**Absences, not to fabricate:**
- This is a university / portfolio project. There are **no real users, no real testimonials, no real usage statistics, no real pricing, and no accreditation or certification**.
- The current landing claims "12.800+ SME Terdaftar", "Rp 5.2M+ Capaian Untung", "99.1%", the named testimonials (Bu Minah, Siska Amelia, and others), "Terakreditasi", "bersertifikat", the "whatsapp gateway" badge (there is no WhatsApp integration), and the "Selamanya Rp 0" / "Kemakmuran Sultan IDR 19k" pricing tiers are fabricated. They must be removed, or shown only as clearly labelled examples.
- There is no thermal printer, Excel tax export, or multi-branch feature; do not advertise them.

## Product Principles

1. **Today's profit first.** Every surface should help the owner answer "untung berapa hari ini?" faster.
2. **Talk, don't fill forms.** Free text is the primary input; forms exist only to correct.
3. **The owner's words, not the accountant's.** Use the vocabulary they already speak; explain a term the first time it matters.
4. **Trustworthy and recoverable.** Nothing is recorded silently or lost silently; every entry can be checked, edited, and undone. The cash book belongs to the owner and stays on their phone unless they choose to share it.
5. **Honest about what it is.** No invented users, numbers, endorsements, or features.

## Accessibility & Inclusion

Derived from the confirmed user profile and operating context; no formal standard was named by the owner of the project, so WCAG 2.1 AA is the working target (inferred, open to change).

- Users aged roughly 30 to 60 on small budget screens: body text at least 16px, no label under 12px, and text contrast meeting WCAG 2.1 AA.
- One-handed, interrupted use: large touch targets, primary actions within thumb reach, input fields at 16px so mobile browsers do not zoom.
- Visible keyboard focus, labelled inputs and buttons, and income/expense signalled by sign or word as well as colour.
- Motion only for state changes, respecting `prefers-reduced-motion`.
