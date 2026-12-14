---
version: 1
slug: "frontend-app-page-tsx"
primary_target: "frontend/app/page.tsx"
related_targets: ["frontend/app/login/page.tsx","frontend/app/register/page.tsx","frontend/features/chat/ChatInterface.tsx","frontend/features/dashboard/DashboardUI.tsx","frontend/features/education/EducationList.tsx"]
---

# Surface brief: logged-in workspace (Catat / Buku Kas / Belajar) + /login + /register

- **Scope:** `frontend/app/page.tsx` (workspace branch only), `features/chat`, `features/dashboard`, `features/education`, `app/login`, `app/register`, `app/globals.css`, `app/layout.tsx`. The logged-out landing is out of scope (later surface round); it must keep rendering as before.
- **Mode:** Operate.
- **Audience and job:** the warung owner (30-60, budget Android, one hand, bright warung by day, fluorescent at night) records money in/out by typing, checks it, fixes it, and reads today's profit against their own target at closing time.
- **Proof:** the owner's own ledger. Demo account data is labelled "Data contoh". No invented numbers or claims.
- **Constraints:** keep Indonesian copy (only jargon, decorative emoji and fabricated claims change; every change listed); keep 3 tabs; tokens portable to Flutter ThemeData; WCAG 2.1 AA; body 16px, labels >= 12px, inputs 16px; motion only for state changes.
- **Open decisions:** whether an AI parse becomes a draft to confirm (not in this round); landing redesign; dark variant dropped for this world (light only).

## Direction contract

**THESIS:** The workspace is a set of rupiah denominations: each tab owns one banknote colour as a full field and the money figures are set big, wide and tabular, so "untung berapa hari ini?" is answered by one number on a banknote-sized field. It refuses the category default of a grey SaaS dashboard with a teal accent, bento KPI tiles and icon-in-square cards.

**OWN-WORLD:** Pale green-grey banknote paper (#F3F5F1), blue-black ink (#1A2230), white sheets without frames or shadows. Denomination fields: Catat blue (Rp50.000) #1F5FA8, Buku Kas purple (Rp10.000) #6B3FA0, Belajar brown (Rp5.000) #7A5B26; money in green (Rp20.000) #1B7047, money out red (Rp100.000) #C0262D. Archivo for all UI; Archivo at wdth 125, weight 800, tabular figures for amounts only, in exactly three sizes (lembar 44px, row 20px, note 16px). A fine guilloche line (two crossing sine waves) is the only ornament. Legal guardrail: colours, numerals and fine lines only; never banknote images, heroes, Garuda, Bank Indonesia text or serial-number pastiche.

**STORY:** The owner sees today's profit against target first, types "laku 12 porsi 240rb", sees a receipt with + sign, word and colour, can Ubah or Batalkan it, and watches the guilloche line extend toward the target mark. At night they open Buku Kas, switch Hari ini / 7 hari / Bulan ini, read masuk - keluar = untung as one right-aligned column, and scan days whose status (tembus target / kurang / rugi) sits on its own row. Belajar offers five quiet lessons in the brown field.

**FIRST VIEWPORT:** Mobile 390x844: blue field across the top holding brand row (WargaFinance, date, profile button) and the Lembar Hari Ini ("Untung hari ini", Rp figure at 44px expanded, "dari target Rp 350.000", percentage, guilloche line with target mark); below on paper the chat thread capped at 680px with receipts (Ubah / Batalkan); chips that only prefill; a 16px composer with a blue send button; bottom tab bar Catat / Buku Kas / Belajar with the active tab's denomination colour. Desktop 1440x900: a top bar in the tab colour with brand, horizontal tabs and profile; the field becomes a 400px left column holding the Lembar; the chat column (max 680px) sits centred in the paper area with the composer pinned under it.

**FORM:** "Warna Uang" (rupiah denomination colours, wide numerals, guilloche line), position 3 of the grounded list, the assigned card of the direction round (kind assigned, chosen by the user in chat). seed:3d82b5c89aedc720. Raises kept: amounts tabular and right-aligned in one column (from Ikeda datamatics); day status on its own row (from doujin catalog); no frames, shadows or boxed icons (from Metro); three fixed amount sizes (from star atlas); one full denomination colour per tab (from acetate tab board). Signature interaction: recording or correcting an entry extends the guilloche line toward the target mark (200-400ms ease-out, reduced-motion snaps).

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
