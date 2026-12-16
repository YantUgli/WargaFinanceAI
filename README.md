# WargaFinance AI

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)
[![CI](https://github.com/YantUgli/WargaFinanceAI/actions/workflows/ci.yml/badge.svg)](https://github.com/YantUgli/WargaFinanceAI/actions/workflows/ci.yml)

**WargaFinance AI** is a chat-first bookkeeping and financial-literacy platform for
Indonesian micro and small businesses (UMKM) — warungs, food stalls, home-based
shops. Instead of filling out forms, an owner just types what happened ("laku 12
porsi 20rb", "beli gas 45 ribu") and an AI assistant parses it into a structured
transaction: type, amount, category, and date.

## Contents

- [How the two clients relate](#how-the-two-clients-relate)
- [Tech stack at a glance](#tech-stack-at-a-glance)
- [Quick start](#quick-start)
- [Contributing](#contributing)
- [License](#license)

This repository is a **monorepo** containing two independent clients that share
the same AI-parsing backend:

```
WargaFinanceAI/
├── frontend/   Next.js 15 web app — landing page, chat AI, dashboard, education
│               modules, and the /api/chat endpoint that both clients rely on.
└── flutter/    Android app (Flutter) — mobile companion built for a Mobile
                Programming university assignment (UAS), with full local
                SQLite persistence.
```

- [`frontend/README.md`](frontend/README.md) — web app docs
- [`flutter/README.md`](flutter/README.md) — mobile app docs

## How the two clients relate

The Next.js app under `frontend/` is not just a website — its `POST /api/chat`
route is the **AI backend** for both clients. It wraps the Gemini API
(`gemini-2.5-flash-lite`) to turn free-text messages into structured transaction
JSON, with a deterministic local parser as a fallback when no API key is
configured or the request fails.

```mermaid
flowchart TD
    WEB["frontend/ (web)<br/>chat UI in browser"]
    MOB["flutter/ (mobile)<br/>Android app"]
    API["frontend/ Next.js server<br/>POST /api/chat"]
    GEMINI["Gemini API<br/>gemini-2.5-flash-lite"]
    FALLBACK["Local fallback parser<br/>(no API key / Gemini error)"]
    DARTFB["Local Dart parser<br/>(flutter/ offline fallback)"]

    WEB -->|"POST /api/chat"| API
    MOB -->|"POST {BASE_URL}/api/chat"| API
    API --> GEMINI
    GEMINI -->|"JSON transaction"| API
    API -.->|"no API key or Gemini error"| FALLBACK
    FALLBACK -.-> API
    API -->|"JSON transaction"| WEB
    API -->|"JSON transaction"| MOB
    MOB -.->|"server unreachable"| DARTFB
```

The web app's transaction data lives in the browser's `localStorage`; the
Flutter app keeps its own local **SQLite** database and only calls the web
backend for AI text parsing — the two clients do not share a database.

## Tech stack at a glance

| | `frontend/` (web) | `flutter/` (mobile) |
|---|---|---|
| Platform | Next.js 15, React 19, TypeScript | Flutter (Android) |
| Styling / UI | Tailwind CSS v4, lucide-react, motion | Material widgets, `fl_chart` |
| AI | `@google/genai` (Gemini) + local fallback parser | calls frontend's `/api/chat` + local Dart fallback parser |
| Persistence | `localStorage` (no database) | SQLite (`sqflite`) |
| State | custom pub-sub store (`chatStore.ts`) | `provider` |

## Quick start

```bash
# Web app
cd frontend
npm install
npm run dev        # http://localhost:3000

# Mobile app (Android emulator/device)
cd flutter
flutter pub get
flutter run
```

See each sub-project's README for environment variables, full feature lists,
API details, and build/deploy instructions.

### Releasing the Android APK

Pushing a `v*` tag runs [`release-apk.yml`](.github/workflows/release-apk.yml),
which builds the release APK and attaches it to a GitHub release as
`WargaFinanceAI.apk`. The landing page's download button points at
`releases/latest/download/WargaFinanceAI.apk`, so keep that asset name.

```bash
git tag v1.0.0 && git push origin v1.0.0
```

## Contributing

Contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) for local
setup, branch/PR conventions, and how to run lint/tests before opening a PR.

## License

Licensed under the Apache License, Version 2.0 — see [LICENSE](LICENSE).

