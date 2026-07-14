# Contributing to WargaFinance AI

Thanks for your interest in contributing! This repo is a monorepo with two
independent clients — `frontend/` (Next.js web app + AI backend) and
`flutter/` (Android app) — so setup and checks differ slightly per client.

## Local setup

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

See [frontend/README.md](frontend/README.md) and [flutter/README.md](flutter/README.md)
for environment variables and further details.

## Branch and PR conventions

- Branch off `main` using a short descriptive name, e.g. `feat/chat-export`
  or `fix/parser-decimal-amounts`.
- Keep PRs focused on a single change; avoid bundling unrelated fixes.
- Write a clear PR title and description explaining the *why*, not just the *what*.

## Before opening a PR

Run the checks relevant to the client(s) you touched:

```bash
# frontend/
npm run lint
npm run build
npm run test

# flutter/
flutter analyze
```

These same checks run in CI (`.github/workflows/ci.yml`) on every push and PR.

## Code style

- Frontend follows the existing ESLint config (`frontend/eslint.config.mjs`).
- Flutter follows the existing Dart analyzer rules (`flutter/analysis_options.yaml`).
- Match the existing patterns in the file you're editing rather than introducing new ones.
