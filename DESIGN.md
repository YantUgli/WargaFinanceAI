---
name: WargaFinance AI
description: Buku kas warung lewat obrolan, dengan warna uang rupiah sebagai sistem visual.
colors:
  paper: "#f3f5f1"
  sheet: "#ffffff"
  paper-sunk: "#e8ece5"
  ink: "#1a2230"
  ink-muted: "#4a5466"
  line: "#d5dbd2"
  line-strong: "#7d8779"
  catat-blue: "#1f5fa8"
  catat-blue-deep: "#174a85"
  catat-blue-tint: "#e4ecf6"
  bukukas-purple: "#6b3fa0"
  bukukas-purple-deep: "#55307f"
  bukukas-purple-tint: "#eee8f5"
  belajar-brown: "#7a5b26"
  belajar-brown-deep: "#5f461c"
  belajar-brown-tint: "#f2ece0"
  money-in-green: "#1b7047"
  money-in-tint: "#e2f0e8"
  money-out-red: "#c0262d"
  money-out-tint: "#f8e4e4"
  on-field: "#ffffff"
  awning-yellow: "#f2b705"
typography:
  amount-lembar:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
    fontVariation: "'wdth' 125"
  amount-row:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
    fontVariation: "'wdth' 125"
  amount-note:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 800
    lineHeight: 1.3
    letterSpacing: "-0.01em"
    fontFeature: "tnum"
    fontVariation: "'wdth' 125"
  headline:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
  title:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.4
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  control: "10px"
  sheet: "16px"
  pill: "9999px"
spacing:
  gutter: "16px"
  field-pad: "32px"
  field-column: "400px"
  thread: "680px"
components:
  button-primary:
    backgroundColor: "{colors.catat-blue}"
    textColor: "{colors.on-field}"
    rounded: "{rounded.control}"
    height: "48px"
    padding: "0 20px"
  button-primary-hover:
    backgroundColor: "{colors.catat-blue-deep}"
  input:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    height: "48px"
    padding: "0 16px"
  chip-prefill:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "40px"
    padding: "0 16px"
  receipt-sheet:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: "16px"
  field-lembar:
    backgroundColor: "{colors.catat-blue}"
    textColor: "{colors.on-field}"
    typography: "{typography.amount-lembar}"
    width: "400px"
---

# Design System: WargaFinance AI

## Overview

**Creative North Star: "Warna Uang"**

The workspace is a set of rupiah denominations. Each tab owns one banknote colour as a full field: Catat is the blue of Rp50.000, Buku Kas the purple of Rp10.000, Belajar the brown of Rp5.000. Money figures are set big, wide and tabular, so the question "untung berapa hari ini?" is answered by one number on a banknote-sized field. Everything else sits on pale green-grey banknote paper in blue-black ink, on white sheets with no frames and no shadows.

The system refuses the category default for finance apps: the grey SaaS dashboard with a teal accent, bento KPI tiles, icon-in-square cards, gradient text and glowing dark mode. The only ornament is a fine guilloché line, two pairs of crossing sine waves, which doubles as the progress meter toward the daily target. Legal guardrail: colours, numerals and fine lines only. Never use banknote images, heroes, the Garuda, Bank Indonesia text or serial-number pastiche.

The use scene is a warung counter: bright daylight by day, fluorescent tubes at night, a phone held in one hand. That is why the theme is light only.

**Key Characteristics:**
- One full denomination colour per tab, carried by `data-tab` on the shell.
- Three amount sizes only, in Archivo at width 125, weight 800, tabular figures.
- Money in is green with a "+" sign; money out is red with a "−" sign. The sign, the word and the colour always travel together.
- White sheets on paper, no shadows, no borders around sheets.
- The guilloché line is the single ornament and the progress meter.

## Colors

Banknote paper and ink, plus five denomination colours that each mean exactly one thing.

### Primary
- **Rp50.000 Blue** (#1f5fa8): The Catat field, the primary button, the send button, links and the default focus accent. Deep (#174a85) is for hover and the user's chat bubble; tint (#e4ecf6) is for selection.
- **Rp10.000 Purple** (#6b3fa0): The Buku Kas field and its selected states only. Deep #55307f, tint #eee8f5.
- **Rp5.000 Brown** (#7a5b26): The Belajar field, its buttons and its recommendation sheet tint (#f2ece0). Deep #5f461c.

### Secondary
- **Rp20.000 Green** (#1b7047): Money in (uang masuk), passed quizzes and the "Sangat Sehat" status. Tint #e2f0e8.
- **Rp100.000 Red** (#c0262d): Money out (uang keluar), losses, delete, errors and "Batalkan". Tint #f8e4e4.

### Neutral
- **Banknote Paper** (#f3f5f1): The page ground under everything that is not a field.
- **Sheet White** (#ffffff): Receipts, ledger rows, lesson cards, inputs.
- **Pressed Paper** (#e8ece5): Disabled send button and empty bar tracks.
- **Blue-black Ink** (#1a2230): All body text (14.5:1 on paper).
- **Muted Ink** (#4a5466): Secondary text and placeholders (7:1 on paper).
- **Hairline** (#d5dbd2): Dividers between rows.
- **Strong Hairline** (#7d8779): Input and chip borders (3.4:1 on paper, the non-text minimum).
- **On Field** (#ffffff, muted at 86% alpha): Text on a denomination field. Measured at ≥ 5:1 on every field.

### Token table and Flutter mapping

| Token (CSS `@theme`) | Value | Role | Flutter (`ThemeData` / `ColorScheme`) |
|---|---|---|---|
| `--color-surface` | #f3f5f1 | Page ground | `scaffoldBackgroundColor`, `ColorScheme.surface` |
| `--color-surface-raised` | #ffffff | Sheets, inputs | `ColorScheme.surfaceContainerLowest`, `CardTheme.color` |
| `--color-surface-sunk` | #e8ece5 | Disabled, track | `ColorScheme.surfaceContainerHighest` |
| `--color-ink` | #1a2230 | Text | `ColorScheme.onSurface` |
| `--color-ink-muted` | #4a5466 | Secondary text | `ColorScheme.onSurfaceVariant` |
| `--color-line` | #d5dbd2 | Dividers | `ColorScheme.outlineVariant`, `DividerThemeData.color` |
| `--color-line-strong` | #7d8779 | Input borders | `ColorScheme.outline`, `InputDecorationTheme.enabledBorder` |
| `--color-accent-catat` | #1f5fa8 | Catat field, primary | `ColorScheme.primary` (base theme) |
| `--color-accent-catat-deep` | #174a85 | Hover, user bubble | `ThemeExtension<WargaColors>.fieldDeep` |
| `--color-accent-catat-tint` | #e4ecf6 | Selection | `ColorScheme.primaryContainer` |
| `--color-accent-bukukas` (+deep, tint) | #6b3fa0 / #55307f / #eee8f5 | Buku Kas field | `Theme(data: base.copyWith(colorScheme: …primary: …))` wrapping the tab |
| `--color-accent-belajar` (+deep, tint) | #7a5b26 / #5f461c / #f2ece0 | Belajar field | Same per-tab `Theme` override |
| `--color-income` / `-tint` | #1b7047 / #e2f0e8 | Money in | `ThemeExtension<WargaColors>.income` / `.incomeTint` |
| `--color-expense` / `-tint` | #c0262d / #f8e4e4 | Money out, errors | `ColorScheme.error` / `ColorScheme.errorContainer` |
| `--color-on-accent` | #ffffff | Text on field | `ColorScheme.onPrimary` |
| `--color-on-accent-muted` | rgb(255 255 255 / .86) | Secondary text on field | `onPrimary.withValues(alpha: 0.86)` |
| `--color-field` (+deep, tint) | per `data-tab` | Active tab's field | The `ColorScheme.primary` of the per-tab `Theme` |
| `--radius-control` | 10px | Buttons, inputs | `BorderRadius.circular(10)` in `FilledButtonThemeData` / `InputDecorationTheme` |
| `--radius-sheet` | 16px | Sheets | `CardTheme.shape: RoundedRectangleBorder(borderRadius: 16)` |
| `--ease-out-quint` | cubic-bezier(.22,1,.36,1) | State changes | `Cubic(0.22, 1, 0.36, 1)` |

### Named Rules
**The One Denomination Rule.** Each tab shows one denomination colour as a full field and nowhere else in that tab, except for the money-direction green and red. A second accent in the same tab is a defect.

**The Sign-Word-Colour Rule.** A money amount always carries its sign (+/−), a word ("uang masuk" / "uang keluar") and its colour together. Colour alone never carries meaning.

## Typography

**Font:** Archivo (next/font/google, variable `wdth` axis), with fallbacks `ui-sans-serif, system-ui, sans-serif`. It is one family for everything. The width axis is the voice: running text is set at the normal width, money is set expanded.

### Hierarchy
- **Amount Lembar** (800, 44px, line-height 1, wdth 125, tabular): The single daily figure in a field. Its "Rp" prefix is half size at wdth 112.
- **Amount Row** (800, 20px, line-height 1.2, wdth 125, tabular): Ledger totals, receipt amounts, day totals.
- **Amount Note** (800, 16px, line-height 1.3, wdth 125, tabular): Inline amounts, percentages, counts in the field.
- **Headline** (700, 24px, leading tight): Field titles (h1) and lesson titles; the auth title grows to 30–36px.
- **Title** (700, 18–20px): Section headings such as "Hitungan hari ini" and "Uang per kategori".
- **Body** (400, 16px, line-height 1.5): All reading text, inputs and chat. Inputs never go below 16px.
- **Label** (600, 14px): Form labels, chips, meta lines.

### Flutter TextTheme mapping
| Role | Flutter |
|---|---|
| Amount Lembar | `displaySmall.copyWith(fontSize: 44, fontWeight: FontWeight.w800, height: 1, fontVariations: [FontVariation('wdth', 125)], fontFeatures: [FontFeature.tabularFigures()])` |
| Amount Row | `titleLarge` with the same overrides at 20 |
| Amount Note | `titleMedium` with the same overrides at 16 |
| Headline | `headlineSmall` (24, w700) |
| Title | `titleLarge` (20, w700) for amounts-free titles; `titleMedium` (18) |
| Body | `bodyLarge` (16, height 1.5) |
| Label | `labelLarge` (14, w600) |

Use `google_fonts` (Archivo) or bundle the variable TTF so the `wdth` axis is available.

### Named Rules
**The Three Sizes Rule.** Amounts exist in 44px, 20px and 16px only. A fourth amount size is a defect.

**The Width Is Money Rule.** The expanded width (wdth 125) is reserved for money figures. Headings and body never use it.

## Layout

- **Shell:** A full-height column. On mobile, the header lives inside the field, and a fixed white bottom tab bar (64px) shows each tab with a small denomination swatch. From `lg` (1024px) up, a 64px top bar in the field colour holds the brand, inline tabs and the profile button.
- **Field and paper:** On mobile, the field sits across the top and the content scrolls below it on paper. On desktop, the field becomes a fixed 400px left column (`grid-cols-[400px_1fr]`) and the paper area scrolls on its own.
- **Measures:** The chat thread is capped at 680px and centred, with the composer pinned under it. Buku Kas content is capped at 768px. Lesson text is capped at 65ch.
- **Rhythm:** 16px gutters on mobile, 32px padding inside fields on desktop, and 24–40px gaps between sections.

## Elevation & Depth

Flat on the page. Depth is tonal: white sheets on paper, and the saturated field against paper. Only things that float above the page carry a soft ambient shadow.

**Shadow Vocabulary**
- `0 12px 32px -12px rgb(26 34 48 / 0.35)`: the profile sheet (dialog over the header).
- `0 8px 24px -8px rgb(26 34 48 / 0.5)`: the undo toast (ink bar with 10px radius, fixed above the tab bar).

**The Paper Has No Shadows Rule.** Sheets, cards, rows and buttons that sit in the page flow never carry a `box-shadow`. Shadows are only for the two floating overlays above.

## Shapes

- Controls (buttons, inputs, selects): 10px radius.
- Sheets (receipts, lesson cards, recommendation and advice sheets): 16px radius, with no border.
- Pills (chips, segmented period control, send button): fully rounded.
- Bars (category amounts): 8px tracks, fully rounded, starting at a true zero.
- The guilloché line is drawn as an SVG stroke 1–1.25px wide, with `vector-effect: non-scaling-stroke`.

## Components

### Buttons
Quiet and solid.
- **Primary:** the field colour (`bg-field`) or Catat blue on auth, white text, 48px tall, 10px radius. Hover uses the deep shade.
- **Secondary:** on a field, a white 1.5px outline pill. On paper, text buttons in the accent colour.
- **Destructive:** red text.
- **Icon-only:** a 44px minimum target with an `aria-label`.
- **Disabled:** pressed paper with muted ink.

### Chips (prefill)
White pills, 40px tall, 1px strong-hairline border, 14px semibold label. They only prefill the composer and select the amount. They never record. On hover the border and text turn blue.

### Inputs
White, 48px tall, 1.5px strong-hairline border, 16px text, 10px radius (the composer is a pill). Focus turns the border to the accent and adds the global ring. On error, `aria-invalid` is set, the message is in red text, and it is tied to the input with `aria-describedby`.

### Navigation
A WAI-ARIA tablist with a roving tabindex and Arrow, Home and End keys.
- **Mobile:** the bottom bar shows a 4px swatch of each tab's denomination; the active tab is bold.
- **Desktop:** the active tab gets a white underline in the top bar.
- **Sub-views** (Ringkasan / Riwayat harian): text tabs with a 2px underline in the field colour.

### Receipt sheet
A white sheet with:
- the label "Tercatat di buku kas"
- the category plus "uang masuk/keluar" in the money colour
- a signed Amount Row on the right
- the description
- text buttons Ubah / Batalkan

A cancelled receipt shows a red status, a struck-through line and "Urungkan".

### Lembar (signature component)
The field block that answers "untung berapa?". It holds:
- a label ("Untung hari ini")
- the Amount Lembar figure
- "Tembus target Rp X" or "dari target Rp X", with the percentage
- the guilloché line

On the guilloché line, a faint layer (30% opacity) shows the whole scale. A solid layer is revealed up to the profit using `clip-path: inset()`, transitioning in 300ms with ease-out-quint (it snaps under reduced motion). A 3px mark shows the target. The scale runs to max(target × 1.25, profit).

**Guilloché in Flutter (CustomPainter).** `lib/guilloche.ts` defines four waves: phases 0, π, π/2 and 3π/2; amplitudes 1, 1, 0.62 and 0.62 of the half-height; stroke weights 1, 1, 0.6 and 0.6. Each wave is a `Path` built with `lineTo` every 2px, using y = mid + amp · sin(2πx/λ + phase) with λ = 26 logical px. In Flutter, paint the faint layer at 30% opacity. Then `canvas.clipRect(Rect.fromLTWH(0, 0, width * fill, height))` and paint the solid layer. Draw the target mark as a 3px `RRect`. Animate `fill` with an `AnimationController` (300ms, `Cubic(0.22, 1, 0.36, 1)`), and skip the animation when `MediaQuery.disableAnimations` is set.

### Profile sheet
A fixed dialog sheet (up to 22rem wide) under the header's profile button. It shows:
- the shop and owner names
- usaha / email
- the demo-data note
- "Keluar akun"

Choosing "Keluar akun" opens a confirm view (Batal / Keluar). Focus moves to Batal. Esc steps back to the panel and then closes it.

## Logo

**The symbol: "Tenda Obrolan".** A warung awning with three scalloped stripes sits above a chat bubble with three dots. The awning stands for the stall and the bubble for recording by talking. The symbol is flat: no gradient, no shadow, no outline. It never shows banknotes, coins or a wallet.

### Colour versions
Each version is a file in `frontend/public/brand/`. Pick the one that matches the ground; never recolour a file in CSS.

| Version | Files | Colours | Use on |
|---|---|---|---|
| White | `simbol-putih.svg`, `lockup-putih.svg` | all #ffffff | A denomination field (the workspace and auth headers) |
| Two-colour | `simbol-dua-warna.svg`, `lockup-dua-warna.svg` | Ink #1a2230, middle stripe Rp50.000 Blue #1f5fa8 | Paper or white (the landing header) |
| Ink | `simbol-tinta.svg`, `lockup-tinta.svg` | all #1a2230 | Paper or white when one colour is wanted |
| Monochrome | `simbol-monokrom.svg`, `lockup-monokrom.svg` | all #000000 | Print, stamps, and single-colour tools |
| App icon | `ikon-32-aplikasi.svg`, `frontend/app/icon.svg` | Blue square #1f5fa8, white stripes and bubble, middle stripe Awning Yellow #f2b705, dots cut out to the blue | Favicon and launcher icons only |

**Awning Yellow (#f2b705)** exists only in the app icon, because a blue stripe would vanish on the blue square. It is not a UI colour: never use it for text, buttons, states or fields.

**Green and red are never logo colours.** They mean money in and money out (see the Sign-Word-Colour Rule).

### Small symbol
`simbol-kecil-putih.svg` and `simbol-kecil-tinta.svg` are drawn for 20px and below. The bubble is solid, with no dots, and the awning stripes are spaced wider so they don't merge. Use the regular symbol above 20px and the small one at 20px and below.

### Lockup and wordmark
In the app the lockup is built in code: the symbol, a 10px gap (`gap-2.5`), then "WargaFinance AI" as live text. The wordmark is Archivo 800 at `text-lg` with `wdth` 112, and "AI" is set at weight 600. The wordmark uses 112, not 125, because 125 is reserved for money (see the Width Is Money Rule).

The `lockup-*.svg` files (205.43 × 64) have the wordmark outlined. They are for use outside the app, such as the README, slides and social images. Nothing in the app loads them.

### Sizes in use

| Place | Version | Size |
|---|---|---|
| Workspace header (`WorkspaceShell.tsx`), auth header (`AuthLayout.tsx`) | White | 28px |
| Landing header (`LandingPage.tsx`) | Two-colour, with the tagline "Buku Kas & Kelas Bisnis" (13px, muted ink) from `sm` up | 32px, 36px from `lg` |
| Landing footer | Small ink | 18px |
| Flutter login screen | `assets/images/simbol-dua-warna-1024.png` | 44px |
| Flutter settings screen | Same PNG | 28px |

Clear space around the symbol is at least a quarter of its height. The symbol is decorative next to the wordmark, so it carries `alt=""` and `aria-hidden="true"`. The text next to it is the accessible name.

### App and launcher icons
- **Web:** `frontend/app/favicon.ico`, `frontend/app/icon.svg` (32px, radius 7) and `frontend/app/apple-icon.png` (512px).
- **Flutter source:** `flutter/assets/icon/icon.png` (512px, full-bleed blue). The adaptive foreground is `icon_foreground.png` and the themed-icon layer is `icon_monochrome.png` (both 432px, symbol kept inside the centre 66/108 safe zone). The adaptive background is #1f5fa8, set in `pubspec.yaml` (`flutter_launcher_icons`) and `android/app/src/main/res/values/colors.xml`. Regenerate the Android icons with `dart run flutter_launcher_icons`.
- **Flutter web:** `flutter/web/icons/Icon-192.png`, `Icon-512.png` and their maskable versions are downscaled from `icon.png`. `flutter/web/manifest.json` uses #1f5fa8 as `theme_color` and `background_color`.

The blue square of the app icon is the one exception to "no icons boxed in squares": launcher and favicon slots need a full-bleed shape.

## Do's and Don'ts

### Do:
- **Do** put one denomination colour per tab on the field through `data-tab` and the `--color-field*` tokens.
- **Do** set every money figure with the `amount` utility in one of the three sizes, right-aligned in its column.
- **Do** pair every amount with its sign, word and colour (green #1b7047 in, red #c0262d out).
- **Do** keep inputs at 16px and touch targets at 44px or more.
- **Do** label demonstration data as "Data contoh".
- **Do** pick the logo file by its ground: white on a field, two-colour or ink on paper, and the small symbol at 20px and below.

### Don't:
- **Don't** use shadows on in-flow sheets or buttons, borders around sheets, or icons boxed in squares.
- **Don't** use banknote images, the Garuda, Bank Indonesia text or serial-number pastiche. Colours, numerals and fine lines only.
- **Don't** add a second ornament beside the guilloché line, and don't use gradient text or glow.
- **Don't** use emoji or Unicode glyphs as icons. Icons come from lucide-react at one stroke weight.
- **Don't** use kickers or eyebrow labels above headings.
- **Don't** add a dark theme without a use-scene reason. The warung scene is lit.
- **Don't** recolour, stretch, outline or add effects to the logo, and don't use Awning Yellow outside the app icon.
