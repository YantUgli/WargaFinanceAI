---
version: 1
slug: "frontend-features-landing-landingpage-tsx"
primary_target: "frontend/features/landing/LandingPage.tsx"
related_targets: ["frontend/features/chat/chatStore.ts"]
---

# Surface brief: logged-out landing page ("Hitung dulu")

- **Scope:** `frontend/features/landing/LandingPage.tsx` (rendered by `app/page.tsx` when no one is signed in), plus the theme-code removal in `features/chat/chatStore.ts` and the shared user bubble (`features/chat/UserBubble.tsx`). Workspace, auth and tokens are inherited, not restyled. `flutter/` untouched.
- **Mode:** Persuade.
- **Audience and job:** the warung owner (30-60, budget Android, one hand) decides whether this app is worth an account: understand "ketik saja, untung hari ini dihitung", believe it with a worked example, then Daftar gratis or try the demo account.
- **Proof:** the real HPP quiz from the education module (HPP Rp6.000, jual Rp10.000, 100% / 40% / 60%), the five real lessons with their real durations, example entries that the app's own parser records the same way, the demo account's own numbers in the example Lembar. All example data labelled "contoh". No stats, testimonials, accreditation, WhatsApp, pricing tiers or "selamanya".
- **Constraints:** light only; Indonesian copy, headline "Warung Sudah Ramai, Tapi Kok Uangnya Gak Terasa?" and closing "Berapa Target Laba Warung Anda Hari Ini?" kept; never mention "proyek kuliah"; footer "© 2026 WargaFinance AI · Proyek sumber terbuka (Apache-2.0)"; WCAG 2.1 AA; touch targets >= 44px (quiz answers >= 56px); no new deps; mobile 390 primary.
- **Open decisions:** whether `motion` stays a dependency now that the landing no longer uses it.

## Direction contract

**THESIS:** The landing opens by making the visitor do the one sum a warung owner gets wrong (untung keripik: jual Rp10.000, modal Rp6.000, berapa persen?), then shows that WargaFinance AI does that arithmetic every day. It refuses the stock SaaS landing: headline over subcopy and a button, a row of stat tiles, feature cards, testimonials and pricing.

**OWN-WORLD:** The workspace's "Warna Uang" world unchanged: banknote paper #F3F5F1, blue-black ink, white sheets with no frames or shadows; each section is one tab's denomination field (Belajar brown #7A5B26 for the quiz, Catat blue #1F5FA8, Buku Kas purple #6B3FA0), Archivo for words, Archivo wdth 125 / 800 / tabular in the three amount sizes for every figure, and the guilloché as the only ornament, here acting as the line under a stacked sum.

**STORY:** The visitor reads the headline, sees 10.000 − 6.000 set as a stacked sum on the brown field, taps an answer, and the guilloché sum line draws itself while "?" becomes 4.000 with the explanation. Then: "WargaFinance AI menghitung ini tiap hari." with Daftar gratis and Coba akun contoh; Catat shows typed entries becoming receipts; Buku Kas shows an example Lembar against a target; five free lessons; data stays on the phone; close on the target question and Daftar gratis.

**FIRST VIEWPORT:** Mobile 390x844: paper header (brand left, "Masuk" right, 44px), then the full-width brown field: h1 headline ~32px, the caption "Coba hitung yang ini dulu: keripik singkong sebungkus, untungnya berapa?", the stacked sum full width (labels left, 44px wide numerals right, guilloché as the sum line, "Untung sebungkus Rp ?"), the question and three stacked answer buttons >= 56px; a fixed white bottom bar with a full-width "Daftar gratis" button. Desktop 1440x900: header with brand, section links, Masuk and Daftar gratis; brown field in two columns (headline + sum left, question + answers + lesson source right); the paper band below with the offer, both CTAs and one example chat entry on the right, all inside 900px.

**FORM:** "Hitung dulu", the dealt lead of the surface round (position in the prior agent's grounded list not recorded), kind assigned, chosen by the user in chat. seed:a808f128caca704b. Signature interaction: answering the quiz draws the guilloché sum line solid (300ms ease-out-quint, snaps under reduced motion) and reveals Rp4.000 in the result row.

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
