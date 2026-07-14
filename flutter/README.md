# WargaFinance AI — Mobile App

Android companion app for [WargaFinance AI](../README.md), built for a Mobile
Programming university assignment (UAS). It's a fresh Flutter/Dart
reimplementation of the [web app](../frontend/)'s core bookkeeping flow — not a
line-by-line port — with full local persistence and offline support added on
top.

- Project: `UAS_04SIFP012_BryantNanur` · Class 04SIFP012 · Bryant Nanur
- Application ID: `com.bryantnanur.uas_04sifp012_bryant_nanur`

## Features

- **5-tab navigation**: Dashboard, Chat AI, Riwayat Transaksi (history), Profil,
  Setting.
- **Chat AI assistant** — same free-text → structured-transaction flow as the
  web app: calls the [frontend](../frontend/)'s `POST /api/chat` endpoint via
  `dio`, and falls back to a local Dart port of the same parsing rules
  (`services/local_parser.dart`) when the backend is unreachable — the app
  keeps working offline.
- **Full CRUD** on transactions backed by a local **SQLite** database
  (`sqflite`) — create/read/update/delete, unlike the web app's `localStorage`
  (which has no update/delete-by-edit).
- **Dashboard** — income/expense totals, daily profit-target progress, and a
  donut chart of expense categories (`fl_chart`).
- **Auth** — login-only (no registration); a demo user is seeded into SQLite on
  first run. Session persists across app restarts via `shared_preferences`.
- **Profile** — edit name/shop name, profile photo via `image_picker`.
- **Settings** — configurable backend `BASE_URL`, daily profit target, dark/light
  theme.
- **Multimedia**: toast notifications (`fluttertoast`), confirmation alert
  dialogs, and an audio cue (`audioplayers`) played when a transaction is saved.
- Custom adaptive launcher icon.

## Tech stack / packages

| Package | Purpose |
|---|---|
| `provider` | state management |
| `sqflite` + `path` | local SQLite database |
| `dio` | HTTP client for the chat AI backend |
| `fl_chart` | dashboard charts |
| `fluttertoast` | toast notifications |
| `image_picker` | profile photo |
| `audioplayers` | save-transaction sound effect |
| `intl` | Rupiah currency / date formatting |
| `shared_preferences` | persisted session + settings |
| `flutter_launcher_icons` *(dev)* | generates the app icon |

## Project structure

```
lib/
├── main.dart
├── models/       # transaction, user, chat_parse_result, categories
├── services/      # db_service (sqflite), ai_service (dio), local_parser, feedback_service
├── providers/      # auth_provider, transaction_provider, settings_provider
├── screens/         # dashboard, chat, history, profile, edit_profile, setting, login, home
├── widgets/          # transaction_tile, transaction_form_sheet
└── utils/             # app_colors, formatter
```

## Backend dependency

The chat AI feature calls the web app's `/api/chat` endpoint — the Flutter app
has no AI logic of its own beyond the offline fallback parser. Point it at a
running instance of [`../frontend/`](../frontend/) via the **Setting** screen's
`BASE_URL`:

| Target | `BASE_URL` |
|---|---|
| Android emulator, backend on same host | `http://10.0.2.2:3000` (default) |
| Physical device, same Wi-Fi | `http://<computer-LAN-IP>:3000` |
| Deployed backend | its public HTTPS URL |

## Getting started

**Prerequisites:** Flutter SDK, Android Studio + Android SDK.

```bash
flutter doctor                      # confirm everything is set up
flutter pub get
flutter run
```

## Demo login

| Email | Password |
|---|---|
| `budi@wargafinance.com` | `pass123` |

(Available as a one-tap "fill demo account" button on the login screen.)

## Building an APK

See [`BUILD.md`](BUILD.md) for the full guide (debug/release builds,
per-ABI splitting, installing to a device). Quick version:

```bash
flutter build apk --release
# output: build/app/outputs/flutter-apk/app-release.apk
```

## Testing

```bash
flutter test
```
