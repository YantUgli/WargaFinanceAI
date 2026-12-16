"use client";

// Logged-out landing page. Opens with an authentic Indonesian warung hero
// (photo + chat-to-profit overlay card + direct CTAs above the fold on both
// mobile and desktop), then walks through Catat (Rp50.000 blue), Buku Kas
// (Rp10.000 purple), and Belajar (Rp5.000 brown, including the interactive
// HPP practice quiz).
import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, Download, X } from "lucide-react";
import { useChatStore } from "../chat/chatStore";
import UserBubble from "../chat/UserBubble";
import { BUNDLED_MODULES } from "../education/EducationList";
import { useLessons } from "@/lib/lessons/useLessons";
import Amount from "../workspace/Amount";
import GuillocheLine from "../workspace/GuillocheLine";
import LembarHariIni from "../workspace/LembarHariIni";
import { categoryLabel, computeTotals, type LedgerEntry } from "@/lib/ledger";

const REPO_URL = "https://github.com/YantUgli/WargaFinanceAI";
// Android app, attached to every GitHub release by .github/workflows/release-apk.yml.
// "latest/download" always points at the newest release, so the link never goes stale.
const APK_URL = process.env.NEXT_PUBLIC_APK_URL || `${REPO_URL}/releases/latest/download/WargaFinanceAI.apk`;

// The quiz is the practice case of "Penetapan Harga Jual & HPP"
const HPP_MODULE = BUNDLED_MODULES.find((m) => m.id === "harga-jual") ?? BUNDLED_MODULES[0];
const QUIZ = HPP_MODULE.practiceScenario;
// Figures from that case's instructions (HPP Rp 6.000, harga jual Rp 10.000)
const HARGA_JUAL = 10000;
const HPP = 6000;
const UNTUNG = HARGA_JUAL - HPP;

// "40% dari harga jual produk" -> ["40%", "dari harga jual produk"]
const QUIZ_OPTIONS = QUIZ.options.map((text, index) => {
  const match = /^(\d+%)\s+(.*)$/.exec(text);
  return {
    letter: String.fromCharCode(65 + index),
    text,
    percent: match ? match[1] : "",
    rest: match ? match[2] : text,
  };
});
const QUIZ_EXPLANATION = QUIZ.explanation.replace(/^Benar!\s*/, "");
const CORRECT_PERCENT = QUIZ_OPTIONS[QUIZ.correctIndex]?.percent ?? "";

// Example entries: what the app records for these messages (labelled "contoh")
const CATAT_EXAMPLES: { message: string; entry: Pick<LedgerEntry, "deskripsi" | "nominal" | "tipe" | "kategori"> }[] = [
  {
    message: "beli gas melon 2 tabung 44rb",
    entry: { deskripsi: "Beli gas melon 2 tabung 44rb", nominal: 44000, tipe: "pengeluaran", kategori: "operasional" },
  },
  {
    message: "kulakan minyak goreng 2 liter 36rb",
    entry: { deskripsi: "Kulakan minyak goreng 2 liter 36rb", nominal: 36000, tipe: "pengeluaran", kategori: "bahan_baku" },
  },
  {
    message: "laku 12 porsi 240rb",
    entry: { deskripsi: "Laku 12 porsi 240rb", nominal: 240000, tipe: "pemasukan", kategori: "penjualan" },
  },
];

// One example day of the demo account (Ayam Geprek Berkah)
const EXAMPLE_TARGET = 350000;
const EXAMPLE_DAY: LedgerEntry[] = [
  { id: "contoh-1", deskripsi: "Pemasukan jualan 25 porsi ayam geprek", nominal: 500000, tipe: "pemasukan", kategori: "penjualan", tanggal: "" },
  { id: "contoh-2", deskripsi: "Beli minyak goreng & bahan dapur ayam", nominal: 220000, tipe: "pengeluaran", kategori: "bahan_baku", tanggal: "" },
  { id: "contoh-3", deskripsi: "Sewa tempat / gerobak harian", nominal: 50000, tipe: "pengeluaran", kategori: "operasional", tanggal: "" },
];
const EXAMPLE_TOTALS = computeTotals(EXAMPLE_DAY);
const EXAMPLE_PCT = Math.round((EXAMPLE_TOTALS.untungBersih / EXAMPLE_TARGET) * 100);
const EXAMPLE_SCALE = Math.max(EXAMPLE_TARGET * 1.25, EXAMPLE_TOTALS.untungBersih);
const EXAMPLE_FILL = Math.max(0, Math.min(1, EXAMPLE_TOTALS.untungBersih / EXAMPLE_SCALE));
const EXAMPLE_MARK = EXAMPLE_TARGET / EXAMPLE_SCALE;

const container = "mx-auto w-full max-w-[1296px] px-5 lg:px-16";
const primaryButton =
  "inline-flex h-12 items-center justify-center rounded-control bg-accent-catat px-5 text-base font-semibold text-on-accent transition-colors hover:bg-accent-catat-deep";
const secondaryButtonOnPaper =
  "inline-flex h-12 items-center justify-center rounded-control border-[1.5px] border-line-strong bg-surface-raised px-5 text-base font-semibold text-ink transition-colors hover:border-accent-catat hover:bg-accent-catat-tint hover:text-accent-catat";

// Read-only copy of the Catat receipt
function ExampleReceipt({
  entry,
  showActions = false,
}: {
  entry: Pick<LedgerEntry, "deskripsi" | "nominal" | "tipe" | "kategori">;
  showActions?: boolean;
}) {
  const isIncome = entry.tipe === "pemasukan";
  return (
    <div className="rounded-sheet bg-surface-raised px-4 py-3">
      <p className="text-sm font-semibold text-ink-muted">Tercatat di buku kas</p>
      <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <span className={`text-sm font-bold ${isIncome ? "text-income" : "text-expense"}`}>
          {categoryLabel(entry.kategori)} · {isIncome ? "uang masuk" : "uang keluar"}
        </span>
        <Amount
          value={isIncome ? entry.nominal : -entry.nominal}
          size="row"
          signed
          className={isIncome ? "text-income" : "text-expense"}
        />
      </div>
      <p className="mt-0.5 text-base text-ink">{entry.deskripsi}</p>
      {showActions && (
        <p aria-hidden="true" className="mt-2.5 flex gap-4 border-t border-line pt-2 text-sm font-semibold text-ink-muted">
          <span>Ubah</span>
          <span>Batalkan</span>
        </p>
      )}
    </div>
  );
}

function HeroVisualStage() {
  return (
    <div className="relative">
      <div className="relative aspect-[16/10] overflow-hidden rounded-[20px] bg-surface-sunk lg:aspect-[4/3]">
        <Image
          src="/images/warung-hero.jpg"
          alt="Pemilik warung tersenyum mencatat jualan lewat HP di meja warung"
          fill
          priority
          unoptimized
          sizes="(max-width: 1024px) 100vw, 560px"
          className="object-cover object-[64%_26%] lg:object-[62%_center]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#1a2230]/40 via-transparent to-transparent"
        />
      </div>

      {/* Floating chat-to-profit proof card anchored cleanly over the empty wooden counter area */}
      <div
        aria-label="Contoh catatan chat menjadi buku kas dan untung hari ini"
        className="relative z-10 mx-2.5 -mt-10 flex flex-col gap-2 rounded-[18px] bg-surface p-3 shadow-[0_18px_40px_-16px_rgb(26_34_48/0.32)] sm:mx-4 sm:-mt-12 sm:p-3.5 lg:absolute lg:bottom-4 lg:-left-7 lg:mx-0 lg:mt-0 lg:w-[308px] lg:gap-2.5"
      >
        <div className="flex justify-end">
          <UserBubble className="px-3.5 py-2 text-sm sm:text-[15px]">laku 30 bungkus keripik 300rb</UserBubble>
        </div>

        <div className="rounded-sheet bg-surface-raised px-3.5 py-2.5">
          <p className="text-xs font-semibold text-ink-muted sm:text-sm">Tercatat di buku kas</p>
          <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <span className="text-xs font-bold text-income sm:text-sm">Penjualan · uang masuk</span>
            <Amount value={300000} size="row" signed className="text-income" />
          </div>
          <p className="mt-0.5 hidden text-sm text-ink lg:block">Laku 30 bungkus keripik 300rb</p>
        </div>

        <div
          data-tab="bukukas"
          className="on-field flex flex-col gap-1.5 rounded-[12px] bg-field px-3.5 py-2.5 text-on-accent"
        >
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold text-on-accent-muted">Untung hari ini (contoh)</span>
            <span className="text-xs font-bold">{EXAMPLE_PCT}% target</span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <Amount value={EXAMPLE_TOTALS.untungBersih} size="row" />
            <span className="text-xs font-semibold text-on-accent-muted">dari Rp 350.000</span>
          </div>
          <GuillocheLine fill={EXAMPLE_FILL} mark={EXAMPLE_MARK} className="text-on-accent" />
        </div>
      </div>
    </div>
  );
}

function HppQuiz() {
  const [picked, setPicked] = useState<number | null>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const firstOptionRef = useRef<HTMLButtonElement>(null);
  const answered = picked !== null;
  const correct = picked === QUIZ.correctIndex;

  const choose = (index: number) => {
    setPicked(index);
    requestAnimationFrame(() => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      feedbackRef.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
    });
  };

  const reset = () => {
    setPicked(null);
    firstOptionRef.current?.focus();
  };

  return (
    <section
      aria-labelledby="hpp-quiz-title"
      data-tab="belajar"
      className="on-field bg-field text-on-accent"
    >
      <div className={`${container} grid gap-8 py-12 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-x-20 lg:py-16`}>
        <div className="flex flex-col">
          <h3 id="hpp-quiz-title" className="text-[1.75rem] font-extrabold leading-[1.15] tracking-[-0.02em] lg:text-[2.25rem]">
            Coba 1 soal latihan: untung keripik singkong
          </h3>
          <p className="mt-3 max-w-[52ch] text-base text-on-accent-muted lg:text-lg">
            Warung sudah ramai, tapi kok uangnya gak terasa? Coba hitung untung sebungkus keripik dari pelajaran{" "}
            “{HPP_MODULE.title}”.
          </p>

          {/* The stacked sum: figures in one right-aligned column, the guilloché is the sum line */}
          <dl className="mt-6 max-w-[640px]">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-1.5">
              <dt className="text-base font-semibold text-on-accent-muted">Harga jual sebungkus</dt>
              <dd className="ml-auto text-right">
                <Amount value={HARGA_JUAL} size="lembar" />
              </dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-1.5">
              <dt className="text-base font-semibold text-on-accent-muted">Modal per bungkus (HPP)</dt>
              <dd className="ml-auto text-right">
                <Amount value={-HPP} size="lembar" />
              </dd>
            </div>
            <GuillocheLine fill={answered ? 1 : 0} className="my-2 text-on-accent" />
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-1.5">
              <dt className="text-base font-bold">Untung sebungkus</dt>
              <dd className="ml-auto text-right">
                {answered ? (
                  <Amount value={UNTUNG} size="lembar" />
                ) : (
                  <span className="amount whitespace-nowrap text-amount-lembar">
                    <span className="amount-unit">Rp</span>
                    <span aria-hidden="true">?</span>
                    <span className="sr-only">belum dihitung</span>
                  </span>
                )}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col lg:pt-1">
          <p id="quiz-question" className="text-xl font-bold leading-snug">
            Untungnya berapa persen dari harga jual?
          </p>
          <p className="mt-1 text-sm text-on-accent-muted">Pilih salah satu jawaban di bawah:</p>
          <div role="group" aria-labelledby="quiz-question" className="mt-4 flex flex-col gap-3">
            {QUIZ_OPTIONS.map((opt, i) => {
              const isPicked = picked === i;
              const isAnswer = i === QUIZ.correctIndex;
              const showRight = answered && isAnswer;
              const showWrong = isPicked && !isAnswer;
              const tone = showRight
                ? "border-surface-raised bg-surface-raised text-income"
                : showWrong
                  ? "border-surface-raised bg-surface-raised text-expense"
                  : answered
                    ? "border-white/55 text-on-accent-muted hover:bg-white/10"
                    : "border-on-accent text-on-accent hover:bg-white/15";
              const badgeTone = showRight
                ? "border-income bg-income-tint text-income"
                : showWrong
                  ? "border-expense bg-expense-tint text-expense"
                  : "border-current";

              return (
                <button
                  key={opt.text}
                  ref={i === 0 ? firstOptionRef : undefined}
                  type="button"
                  aria-pressed={isPicked}
                  onClick={() => choose(i)}
                  className={`flex min-h-14 items-center gap-3.5 rounded-full border-[1.5px] px-4 py-2 text-left transition-colors lg:min-h-16 lg:px-5 ${tone}`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-sm font-bold ${badgeTone}`}
                  >
                    {showRight ? (
                      <Check className="h-4 w-4" strokeWidth={2.5} />
                    ) : showWrong ? (
                      <X className="h-4 w-4" strokeWidth={2.5} />
                    ) : (
                      opt.letter
                    )}
                  </span>
                  <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="amount text-amount-row">{opt.percent}</span>
                    <span className="text-base font-semibold">
                      {opt.rest}
                      {showRight && <span className="sr-only"> (jawaban benar)</span>}
                      {showWrong && <span className="sr-only"> (pilihan Anda, belum tepat)</span>}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div ref={feedbackRef} role="status" aria-live="polite" className="scroll-mb-28">
            {answered && (
              <div className="mt-4 rounded-sheet bg-surface-raised px-4 py-4 text-ink">
                <p className={`text-base font-bold ${correct ? "text-income" : "text-expense"}`}>
                  {correct ? `Benar, ${CORRECT_PERCENT}.` : `Belum tepat. Jawabannya ${CORRECT_PERCENT}.`}
                </p>
                <p className="mt-1 text-base">{QUIZ_EXPLANATION}</p>
                <button
                  type="button"
                  onClick={reset}
                  className="-ml-3 mt-2 h-11 rounded-control px-3 text-base font-semibold text-accent-belajar underline underline-offset-4 hover:bg-accent-belajar-tint"
                >
                  Ulangi soal
                </button>
              </div>
            )}
          </div>

          <p className="mt-5 text-sm text-on-accent-muted">
            Soal dari pelajaran “{HPP_MODULE.title}” · {HPP_MODULE.duration} · gratis
          </p>
        </div>
      </div>
    </section>
  );
}

// Height of the phone action bar plus a little air, in px
const ACTION_BAR_CLEARANCE = 96;

export default function LandingPage() {
  const { modules } = useLessons();
  const heroEndRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef<HTMLElement>(null);
  const [showStickyCta, setShowStickyCta] = useState(false);

  // Show mobile sticky CTA only after the hero leaves view AND before the closing CTA enters view,
  // so it never duplicates an on-screen "Daftar gratis" button.
  useEffect(() => {
    const marker = heroEndRef.current;
    if (!marker) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const pastHero = marker.getBoundingClientRect().top < window.innerHeight - ACTION_BAR_CLEARANCE;
      const closingTop = closingRef.current?.getBoundingClientRect().top ?? Infinity;
      const closingVisible = closingTop < window.innerHeight - 40;
      setShowStickyCta(pastHero && !closingVisible);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const { startDemo } = useChatStore();

  // Opens local demo mode with sample data; no network request
  const openDemo = () => {
    startDemo();
    window.scrollTo(0, 0);
  };

  return (
    <div className="landing-root flex min-h-dvh flex-col bg-surface text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-accent-catat focus:px-4 focus:py-2.5 focus:text-base focus:font-semibold focus:text-on-accent"
      >
        Lewati ke isi utama
      </a>

      <header className="border-b border-line bg-surface">
        <div className={`${container} flex min-h-16 items-center gap-6 lg:min-h-[72px]`}>
          <span className="flex shrink-0 items-center gap-2.5 leading-tight lg:gap-3">
            <Image
              src="/brand/simbol-dua-warna.svg"
              alt=""
              width={36}
              height={36}
              unoptimized
              aria-hidden="true"
              className="h-8 w-8 shrink-0 lg:h-9 lg:w-9"
            />
            <span className="flex flex-col leading-tight">
              <span className="whitespace-nowrap text-lg font-extrabold tracking-tight [font-variation-settings:'wdth'_112] lg:text-xl">
                WargaFinance <span className="font-semibold">AI</span>
              </span>
              <span className="whitespace-nowrap text-xs font-semibold text-ink-muted sm:text-[13px]">
                Buku Kas &amp; Kelas Bisnis
              </span>
            </span>
          </span>
          <nav aria-label="Bagian halaman" className="ml-auto hidden items-center gap-1 lg:flex">
            {[
              ["#catat", "Catat"],
              ["#bukukas", "Buku Kas"],
              ["#belajar", "Belajar"],
              ["#aplikasi", "Aplikasi Android"],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="inline-flex h-11 items-center rounded-control px-4 text-base font-semibold text-ink hover:bg-surface-sunk"
              >
                {label}
              </a>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 lg:ml-0">
            <Link
              href="/login"
              className="-mr-2 inline-flex h-11 items-center rounded-control px-3 text-base font-semibold text-accent-catat underline underline-offset-4 hover:bg-accent-catat-tint lg:mr-0 lg:px-4"
            >
              Masuk
            </Link>
            <Link href="/register" className={`${primaryButton} max-lg:hidden`}>
              Daftar gratis
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex flex-col">
        {/* Hero: Option A (Authentic warung scene + chat-to-profit proof card + mobile-first above-the-fold polish) */}
        <section aria-labelledby="hero-title" className="bg-surface pb-8 pt-5 sm:pb-12 sm:pt-8 lg:pb-16 lg:pt-14">
          <div className={`${container} grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:items-center lg:gap-x-14`}>
            {/* Headline & lead: compact on mobile so visual proof + CTAs stay above the fold */}
            <div className="flex flex-col">
              <h1
                id="hero-title"
                className="max-w-[17ch] text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.025em] text-ink sm:text-[2.375rem] lg:text-[3.25rem]"
              >
                Catat jualan seperti chat, langsung tahu untung hari ini.
              </h1>
              <p className="mt-2.5 max-w-[48ch] text-[15px] leading-snug text-ink-muted sm:mt-4 sm:text-lg sm:leading-relaxed">
                Tulis pemasukan dan belanja warung dengan bahasa sehari-hari. WargaFinance AI merapikan buku kas dan
                menghitung untung bersih Anda otomatis.
              </p>

              {/* Desktop benefits checklist (on mobile these sit cleanly in the 3-pillar strip right below the hero) */}
              <ul className="mt-6 hidden flex-col gap-2.5 lg:flex">
                {[
                  "Cukup ketik biasa, tanpa tabel rumit atau istilah akuntansi",
                  "Tutup warung langsung lihat untung hari ini dibanding target",
                  "Gratis 5 pelajaran usaha & catatan tetap aman di HP Anda",
                ].map((point) => (
                  <li key={point} className="flex items-start gap-2.5 text-[15px] font-semibold text-ink">
                    <Check aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-income" strokeWidth={2.5} />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              {/* Desktop CTA block */}
              <div className="mt-7 hidden flex-wrap items-center gap-3 lg:flex">
                <Link href="/register" className={primaryButton}>
                  Daftar gratis
                </Link>
                <button type="button" onClick={openDemo} className={secondaryButtonOnPaper}>
                  Coba demo
                </button>
              </div>
              <p className="mt-2.5 hidden text-sm text-ink-muted lg:block">
                Mode demo “Ayam Geprek Berkah” sudah berisi data contoh. Tidak perlu daftar.
              </p>
              <a
                href="#aplikasi"
                className="-ml-2 mt-3 hidden h-11 items-center gap-2 self-start rounded-control px-2 text-base font-semibold text-accent-catat underline underline-offset-4 hover:bg-accent-catat-tint lg:inline-flex"
              >
                <Download aria-hidden="true" className="h-5 w-5" strokeWidth={2.25} />
                Pakai HP Android? Unduh aplikasinya
              </a>
            </div>

            {/* Visual anchor: appears immediately under headline+lead on mobile to attract attention above the fold */}
            <HeroVisualStage />

            {/* Mobile CTA block: placed right below the visual proof card, comfortably inside thumb reach on 390x844 */}
            <div className="flex flex-col gap-2 pt-1 lg:hidden">
              <div className="grid grid-cols-2 gap-2.5">
                <Link href="/register" className={`${primaryButton} px-3 text-[15px]`}>
                  Daftar gratis
                </Link>
                <button type="button" onClick={openDemo} className={`${secondaryButtonOnPaper} px-3 text-[15px]`}>
                  Coba demo
                </button>
              </div>
              <p className="text-center text-xs text-ink-muted sm:text-left sm:text-sm">
                Mode demo “Ayam Geprek Berkah” sudah berisi data contoh. Tidak perlu daftar.
              </p>
              <a
                href="#aplikasi"
                className="inline-flex h-11 items-center justify-center gap-2 self-center rounded-control px-3 text-[15px] font-semibold text-accent-catat underline underline-offset-4 hover:bg-accent-catat-tint sm:-ml-3 sm:self-start"
              >
                <Download aria-hidden="true" className="h-5 w-5" strokeWidth={2.25} />
                Unduh aplikasi Android
              </a>
            </div>
          </div>
        </section>

        <div ref={heroEndRef} aria-hidden="true" />

        {/* Three denomination pillars strip: immediate orientation to Catat, Buku Kas, Belajar */}
        <section aria-label="Tiga bagian utama WargaFinance AI" className="border-y border-line bg-surface-raised py-7 lg:py-8">
          <div className={`${container} grid gap-5 md:grid-cols-3 md:gap-8`}>
            <a href="#catat" className="group flex items-start gap-3 rounded-control p-1 -m-1 hover:bg-surface">
              <span aria-hidden="true" className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-accent-catat" />
              <span>
                <span className="block text-base font-bold text-ink group-hover:text-accent-catat">Catat lewat obrolan</span>
                <span className="mt-0.5 block text-sm text-ink-muted">
                  Tulis “beli gas melon 2 tabung 44rb” seperti kirim pesan, langsung masuk buku kas.
                </span>
              </span>
            </a>
            <a href="#bukukas" className="group flex items-start gap-3 rounded-control p-1 -m-1 hover:bg-surface">
              <span aria-hidden="true" className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-accent-bukukas" />
              <span>
                <span className="block text-base font-bold text-ink group-hover:text-accent-bukukas">Buku Kas &amp; Target Harian</span>
                <span className="mt-0.5 block text-sm text-ink-muted">
                  Uang masuk dikurangi uang keluar, langsung dibandingkan dengan target untung Anda.
                </span>
              </span>
            </a>
            <a href="#belajar" className="group flex items-start gap-3 rounded-control p-1 -m-1 hover:bg-surface">
              <span aria-hidden="true" className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-accent-belajar" />
              <span>
                <span className="block text-base font-bold text-ink group-hover:text-accent-belajar">Belajar usaha + latihan</span>
                <span className="mt-0.5 block text-sm text-ink-muted">
                  5 pelajaran praktis termasuk hitung modal &amp; harga jual, lengkap dengan soal latihan.
                </span>
              </span>
            </a>
          </div>
        </section>

        {/* Catat: Rp50.000 blue, aligned to the same container grid across all viewports */}
        <section id="catat" aria-labelledby="catat-title" data-tab="catat" className="scroll-mt-4 bg-surface">
          <div className={`${container} grid gap-8 py-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-16 lg:py-20`}>
            <div className="on-field rounded-sheet bg-field p-6 text-on-accent sm:p-8 lg:sticky lg:top-8 lg:p-10">
              <h2 id="catat-title" className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.01em] lg:text-[2.125rem]">
                Catat cukup diketik
              </h2>
              <p className="mt-4 text-base leading-relaxed text-on-accent-muted lg:text-lg">
                Tulis yang terjadi di warung seperti mengirim pesan. WargaFinance AI membaca uang masuk atau keluar,
                jumlahnya, dan kategorinya, lalu menuliskannya ke buku kas.
              </p>
              <p className="mt-4 text-base leading-relaxed text-on-accent-muted lg:text-lg">
                Salah baca? Setiap catatan bisa diubah atau dibatalkan. Kalau AI sedang tidak tersambung, pencatat
                cadangan di HP tetap mengenali catatan sederhana.
              </p>
            </div>
            <figure className="flex flex-col gap-5">
              <figcaption className="text-sm font-semibold text-ink-muted">Contoh obrolan di Catat</figcaption>
              {CATAT_EXAMPLES.map((ex, idx) => (
                <div key={ex.message} className="flex flex-col gap-2">
                  <div className="flex justify-end">
                    <UserBubble>{ex.message}</UserBubble>
                  </div>
                  <ExampleReceipt entry={ex.entry} showActions={idx === 0} />
                </div>
              ))}
            </figure>
          </div>
        </section>

        {/* Buku Kas: Rp10.000 purple, aligned to the same container grid with subtle divider */}
        <section id="bukukas" aria-labelledby="bukukas-title" data-tab="bukukas" className="scroll-mt-4 border-t border-line bg-surface">
          <div className={`${container} grid gap-8 py-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:gap-16 lg:py-20`}>
            <div className="on-field rounded-sheet bg-field p-6 text-on-accent sm:p-8 lg:sticky lg:top-8 lg:p-10">
              <h2 id="bukukas-title" className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.01em] lg:text-[2.125rem]">
                Untung hari ini, dibanding target
              </h2>
              <p className="mt-4 text-base leading-relaxed text-on-accent-muted lg:text-lg">
                Saat tutup warung, buka Buku Kas: uang masuk dikurangi uang keluar, dibandingkan dengan target harian
                yang Anda tentukan sendiri. Bisa dilihat untuk hari ini, 7 hari, atau bulan ini.
              </p>
              <div className="mt-6 flex flex-col gap-2 border-t border-white/20 pt-5">
                <p className="text-sm font-semibold text-on-accent-muted">Data contoh: warung ayam geprek</p>
                <LembarHariIni
                  id="contoh-lembar"
                  label="Untung hari ini"
                  untung={EXAMPLE_TOTALS.untungBersih}
                  target={EXAMPLE_TARGET}
                  headingLevel="h3"
                />
              </div>
            </div>
            <div className="flex flex-col gap-8">
              <section aria-labelledby="contoh-hitungan-title" className="rounded-sheet bg-surface-raised p-5 sm:p-6">
                <h3 id="contoh-hitungan-title" className="text-xl font-bold">
                  Hitungan hari ini <span className="text-base font-semibold text-ink-muted">(contoh)</span>
                </h3>
                <dl className="mt-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5">
                    <dt className="text-base">
                      Total Penjualan <span className="text-sm font-semibold text-income">(uang masuk)</span>
                    </dt>
                    <dd className="ml-auto text-right text-income">
                      <Amount value={EXAMPLE_TOTALS.pemasukan} size="row" signed />
                    </dd>
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-line py-2.5">
                    <dt className="text-base">
                      Total Pengeluaran <span className="text-sm font-semibold text-expense">(uang keluar)</span>
                    </dt>
                    <dd className="ml-auto text-right text-expense">
                      <Amount value={-EXAMPLE_TOTALS.pengeluaran} size="row" />
                    </dd>
                  </div>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t-2 border-ink py-2.5">
                    <dt className="text-base font-bold">Untung Bersih</dt>
                    <dd className="ml-auto text-right text-ink">
                      <Amount value={EXAMPLE_TOTALS.untungBersih} size="row" />
                    </dd>
                  </div>
                </dl>
              </section>
              <section aria-labelledby="contoh-catatan-title" className="rounded-sheet bg-surface-raised p-5 sm:p-6">
                <h3 id="contoh-catatan-title" className="text-xl font-bold">
                  Catatan hari ini <span className="text-base font-semibold text-ink-muted">(contoh)</span>
                </h3>
                <ul className="mt-3 flex flex-col">
                  {EXAMPLE_DAY.map((tx, i) => {
                    const isIncome = tx.tipe === "pemasukan";
                    return (
                      <li
                        key={tx.id}
                        className={`flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5 ${i > 0 ? "border-t border-line" : ""}`}
                      >
                        <span className="flex flex-col">
                          <span className="text-base">{tx.deskripsi}</span>
                          <span className={`text-sm font-semibold ${isIncome ? "text-income" : "text-expense"}`}>
                            {categoryLabel(tx.kategori)} · {isIncome ? "uang masuk" : "uang keluar"}
                          </span>
                        </span>
                        <Amount
                          value={isIncome ? tx.nominal : -tx.nominal}
                          size="note"
                          signed
                          className={`ml-auto ${isIncome ? "text-income" : "text-expense"}`}
                        />
                      </li>
                    );
                  })}
                </ul>
              </section>
              <p className="text-base text-ink-muted">
                Tambahan modal dan uang yang diambil untuk keperluan pribadi tetap dicatat, tapi tidak dihitung sebagai
                untung.
              </p>
            </div>
          </div>
        </section>

        {/* Belajar: the five real lessons + Rp5.000 brown HPP quiz in its proper home */}
        <section id="belajar" aria-labelledby="belajar-title" className="scroll-mt-4 border-t border-line bg-surface py-14 lg:py-20">
          <div className={`${container} grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-x-16`}>
            <div className="flex flex-col gap-4">
              <h2 id="belajar-title" className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.01em] lg:text-[2.125rem]">
                5 pelajaran usaha gratis
              </h2>
              <p className="text-base leading-relaxed text-ink-muted lg:text-lg">
                Tiap pelajaran memakai contoh kasus warung dan ditutup dengan satu soal latihan, seperti soal keripik di
                bawah.
              </p>
              <Link href="/register" className={`${primaryButton} self-start`}>
                Daftar gratis untuk mulai belajar
              </Link>
            </div>
            <ul className="flex flex-col rounded-sheet bg-surface-raised px-5">
              {modules.map((m, i) => (
                <li key={m.id} className={`flex flex-col gap-1 py-5 ${i > 0 ? "border-t border-line" : ""}`}>
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                    <h3 className="text-lg font-bold leading-snug">{m.title}</h3>
                    <span className="shrink-0 text-sm font-semibold text-ink-muted">
                      {m.difficulty} · {m.duration}
                    </span>
                  </div>
                  <p className="text-base text-ink-muted">{m.shortDescription}</p>
                  {m.id === HPP_MODULE.id && (
                    <p className="text-sm font-semibold text-accent-belajar">
                      Soal latihan keripik di bawah diambil dari pelajaran ini.
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <HppQuiz />

        {/* Data stays on the phone: reassuring & plain language */}
        <section aria-labelledby="data-title" className={`${container} py-14 lg:py-20`}>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-x-16">
            <h2 id="data-title" className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.01em] lg:text-[2.125rem]">
              Data tetap di HP Anda
            </h2>
            <div className="flex max-w-[65ch] flex-col gap-3 text-base lg:text-lg">
              <p className="font-semibold text-ink">
                Catatan warung tersimpan langsung di HP Anda, bukan di server luar — pribadi dan tetap ringan dipakai.
              </p>
              <p className="text-ink-muted">
                Hanya teks pesan catatan yang dikirim untuk dibaca AI. Supaya buku kas tetap utuh, cukup gunakan browser
                yang sama dan jangan hapus data situs browser Anda.
              </p>
            </div>
          </div>
        </section>

        {/* Android app: direct APK download from the latest GitHub release */}
        <section id="aplikasi" aria-labelledby="aplikasi-title" className="scroll-mt-4 border-t border-line bg-surface-raised">
          <div className={`${container} grid gap-6 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-x-16 lg:py-20`}>
            <h2 id="aplikasi-title" className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.01em] lg:text-[2.125rem]">
              Ada juga aplikasinya untuk HP Android
            </h2>
            <div className="flex max-w-[65ch] flex-col gap-4 text-base lg:text-lg">
              <p className="font-semibold text-ink">
                Pasang sekali di HP, lalu catat jualan langsung dari layar utama. Catatan tersimpan di HP dan pencatat
                cadangan tetap jalan walau sinyal sedang hilang.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
                <a href={APK_URL} className={`${primaryButton} gap-2`}>
                  <Download aria-hidden="true" className="h-5 w-5" strokeWidth={2.25} />
                  Unduh aplikasi Android (APK)
                </a>
                <span className="text-sm text-ink-muted">Gratis · file APK langsung, bukan dari Play Store</span>
              </div>
              <ol className="mt-2 flex list-decimal flex-col gap-1.5 pl-5 text-base text-ink-muted">
                <li>Ketuk tombol di atas, tunggu file selesai diunduh.</li>
                <li>Buka file “WargaFinanceAI.apk” dari notifikasi atau folder Download.</li>
                <li>Kalau HP bertanya, izinkan “Instal aplikasi tidak dikenal” untuk browser Anda, lalu ketuk Instal.</li>
              </ol>
              <p className="text-sm text-ink-muted">
                Aplikasi Android punya catatan sendiri, terpisah dari catatan di browser ini.
              </p>
            </div>
          </div>
        </section>

        {/* Closing: back to the target, in Catat blue */}
        <section ref={closingRef} aria-labelledby="closing-title" data-tab="catat" className="on-field bg-field text-on-accent">
          <div className={`${container} flex flex-col gap-5 py-14 lg:py-20`}>
            <h2 id="closing-title" className="max-w-[18ch] text-[2rem] font-extrabold leading-[1.1] tracking-[-0.02em] lg:text-[3.25rem]">
              Berapa Target Untung Warung Anda Hari Ini?
            </h2>
            <p className="max-w-[58ch] text-lg text-on-accent-muted">
              Tentukan targetnya, lalu catat jualan pertama hari ini. Daftar gratis, catatannya tersimpan rapi di HP Anda.
            </p>
            <div className="max-w-[520px]">
              <GuillocheLine fill={0.66} mark={0.8} className="text-on-accent" />
              <div className="mt-1.5 flex justify-between text-xs font-semibold text-on-accent-muted">
                <span>Rp 0</span>
                <span>Target harian Anda</span>
              </div>
            </div>
            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/register"
                className="inline-flex h-12 items-center justify-center rounded-control bg-surface-raised px-6 text-base font-semibold text-accent-catat transition-colors hover:bg-accent-catat-tint"
              >
                Daftar gratis
              </Link>
              <button
                type="button"
                onClick={openDemo}
                className="inline-flex h-12 items-center justify-center rounded-control border-[1.5px] border-on-accent px-6 text-base font-semibold text-on-accent transition-colors hover:bg-white/15"
              >
                Coba demo
              </button>
            </div>
            <p className="text-sm text-on-accent-muted">
              Mode demo “Ayam Geprek Berkah” sudah berisi data contoh. Tidak perlu daftar.
            </p>
          </div>
        </section>
      </main>

      <footer className={`${container} py-8 text-sm text-ink-muted`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="inline-flex items-center gap-2">
            <Image
              src="/brand/simbol-kecil-tinta.svg"
              alt=""
              width={18}
              height={18}
              unoptimized
              aria-hidden="true"
              className="h-[18px] w-[18px] shrink-0"
            />
            <span>© 2026 WargaFinance AI · Proyek sumber terbuka (Apache-2.0)</span>
          </p>
          <span className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a
              href={APK_URL}
              className="font-semibold text-accent-catat underline underline-offset-4 hover:text-accent-catat-deep"
            >
              Unduh APK Android
            </a>
            <a
              href={REPO_URL}
              className="font-semibold text-accent-catat underline underline-offset-4 hover:text-accent-catat-deep"
              target="_blank"
              rel="noreferrer"
            >
              Lihat kode di GitHub
            </a>
          </span>
        </div>
      </footer>

      {/* Phones: floating action bar only when neither hero nor closing CTA is visible */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface-raised px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 motion-safe:transition-[transform,visibility] motion-safe:duration-300 motion-safe:ease-[var(--ease-out-quint)] lg:hidden ${
          showStickyCta ? "visible translate-y-0" : "invisible translate-y-full"
        }`}
      >
        <Link href="/register" className={`${primaryButton} w-full`}>
          Daftar gratis
        </Link>
      </div>
    </div>
  );
}
