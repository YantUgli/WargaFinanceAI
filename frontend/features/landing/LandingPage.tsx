"use client";

// Logged-out landing page. It opens on the HPP quiz from the Belajar module
// (a stacked sum on the Rp5.000 brown field), then walks through the three
// workspace tabs in their own denomination colours.
import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, X } from "lucide-react";
import { useChatStore } from "../chat/chatStore";
import UserBubble from "../chat/UserBubble";
import { EDUCATION_MODULES } from "../education/EducationList";
import Amount from "../workspace/Amount";
import GuillocheLine from "../workspace/GuillocheLine";
import LembarHariIni from "../workspace/LembarHariIni";
import { categoryLabel, computeTotals, type LedgerEntry } from "@/lib/ledger";
import { DEMO_EMAIL } from "@/lib/userStorage";

const DEMO_PASSWORD = "pass123";
const REPO_URL = "https://github.com/YantUgli/WargaFinanceAI";

// The quiz is the practice case of "Penetapan Harga Jual & HPP"
const HPP_MODULE = EDUCATION_MODULES.find((m) => m.id === "harga-jual") ?? EDUCATION_MODULES[0];
const QUIZ = HPP_MODULE.practiceScenario;
// Figures from that case's instructions (HPP Rp 6.000, harga jual Rp 10.000)
const HARGA_JUAL = 10000;
const HPP = 6000;
const UNTUNG = HARGA_JUAL - HPP;

// "40% dari harga jual produk" -> ["40%", "dari harga jual produk"]
const QUIZ_OPTIONS = QUIZ.options.map((text) => {
  const match = /^(\d+%)\s+(.*)$/.exec(text);
  return { text, percent: match ? match[1] : "", rest: match ? match[2] : text };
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

const container = "mx-auto w-full max-w-[1296px] px-5 lg:px-18";
const primaryButton =
  "inline-flex h-12 items-center justify-center rounded-control bg-accent-catat px-6 text-base font-semibold text-on-accent hover:bg-accent-catat-deep";
const demoButtonOnPaper =
  "inline-flex h-12 items-center justify-center rounded-control px-4 text-base font-semibold text-accent-catat underline underline-offset-4 hover:bg-accent-catat-tint";

// Read-only copy of the Catat receipt
function ExampleReceipt({ entry }: { entry: Pick<LedgerEntry, "deskripsi" | "nominal" | "tipe" | "kategori"> }) {
  const isIncome = entry.tipe === "pemasukan";
  return (
    <div className="rounded-sheet bg-surface-raised px-4 py-3">
      <p className="text-sm font-semibold text-ink-muted">Tercatat di buku kas</p>
      <div className="mt-1 flex items-baseline justify-between gap-3">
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
    // Bring the explanation into view on small screens (above the sticky bar)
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
      aria-labelledby="hero-title"
      data-tab="belajar"
      className="on-field bg-field text-on-accent"
    >
      <div className={`${container} grid gap-8 pb-10 pt-7 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-x-24 lg:pb-12 lg:pt-11`}>
        <div className="flex flex-col">
          <h1 id="hero-title" className="text-[2rem] font-extrabold leading-[1.1] tracking-[-0.02em] lg:text-[3.25rem]">
            Warung Sudah Ramai, Tapi Kok Uangnya Gak Terasa?
          </h1>
          <p className="mt-4 text-lg font-semibold text-on-accent-muted lg:text-xl">
            Coba hitung yang ini dulu: keripik singkong sebungkus, untungnya berapa?
          </p>

          {/* The stacked sum: figures in one right-aligned column, the guilloché is the sum line */}
          <dl className="mt-6 max-w-[760px] lg:mt-8">
            <div className="flex items-baseline justify-between gap-4 py-1.5">
              <dt className="text-base font-semibold text-on-accent-muted">Harga jual sebungkus</dt>
              <dd className="text-right">
                <Amount value={HARGA_JUAL} size="lembar" />
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 py-1.5">
              <dt className="text-base font-semibold text-on-accent-muted">Modal (HPP) sebungkus</dt>
              <dd className="text-right">
                <Amount value={-HPP} size="lembar" />
              </dd>
            </div>
            <GuillocheLine fill={answered ? 1 : 0} className="my-2 text-on-accent" />
            <div className="flex items-baseline justify-between gap-4 py-1.5">
              <dt className="text-base font-bold">Untung sebungkus</dt>
              <dd className="text-right">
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

        <div className="flex flex-col lg:pt-2">
          <p id="quiz-question" className="text-xl font-bold leading-snug">
            Untungnya berapa persen dari harga jual?
          </p>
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
              return (
                <button
                  key={opt.text}
                  ref={i === 0 ? firstOptionRef : undefined}
                  type="button"
                  aria-pressed={isPicked}
                  onClick={() => choose(i)}
                  className={`flex min-h-14 flex-row-reverse items-center justify-between gap-4 rounded-full border-[1.5px] px-6 py-2 text-left lg:min-h-16 ${tone}`}
                >
                  <span className="amount text-amount-row">{opt.percent}</span>
                  <span className="flex items-center gap-2 text-base font-semibold">
                    {showRight && <Check aria-hidden="true" className="h-5 w-5 shrink-0" strokeWidth={2.5} />}
                    {showWrong && <X aria-hidden="true" className="h-5 w-5 shrink-0" strokeWidth={2.5} />}
                    <span>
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
  const router = useRouter();
  // The phone action bar waits until the quiz has scrolled clear of it, so it
  // never covers an answer or a focused control in the hero
  const heroEndRef = useRef<HTMLDivElement>(null);
  const [heroPassed, setHeroPassed] = useState(false);

  // A scroll listener rather than an IntersectionObserver: a long jump (scrollTo,
  // a fling, Home/End) can carry the marker across the band without the observer
  // ever seeing it intersect, which left the bar in the wrong state.
  useEffect(() => {
    const marker = heroEndRef.current;
    if (!marker) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      setHeroPassed(marker.getBoundingClientRect().top < window.innerHeight - ACTION_BAR_CLEARANCE);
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
  const { loginUser } = useChatStore();

  // Signs in to the demo account; the home page then shows the workspace
  const openDemo = () => {
    const res = loginUser(DEMO_EMAIL, DEMO_PASSWORD);
    if (res && res.success) {
      window.scrollTo(0, 0);
    } else {
      router.push("/login");
    }
  };

  return (
    <div className="landing-root flex min-h-dvh flex-col bg-surface pb-24 text-ink lg:pb-0">
      <header className={`${container} flex h-16 items-center gap-8 lg:h-[72px]`}>
        <span className="flex shrink-0 items-center gap-3 leading-tight">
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
              WargaFinance AI
            </span>
            <span className="hidden whitespace-nowrap text-[13px] font-semibold text-ink-muted sm:block">Buku Kas &amp; Kelas Bisnis</span>
          </span>
        </span>
        <nav aria-label="Bagian halaman" className="ml-auto hidden items-center gap-1 lg:flex">
          {[
            ["#catat", "Catat"],
            ["#bukukas", "Buku Kas"],
            ["#belajar", "Belajar"],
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
            className="-mr-3 inline-flex h-11 items-center rounded-control px-3 text-base font-semibold text-accent-catat underline underline-offset-4 hover:bg-accent-catat-tint lg:mr-0 lg:px-4"
          >
            Masuk
          </Link>
          <Link href="/register" className={`${primaryButton} max-lg:hidden`}>
            Daftar gratis
          </Link>
        </div>
      </header>

      <main className="flex flex-col">
        <HppQuiz />
        <div ref={heroEndRef} aria-hidden="true" />

        {/* The offer, right under the sum */}
        <section aria-labelledby="offer-title" className={`${container} grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-x-24 lg:py-9`}>
          <div>
            <h2 id="offer-title" className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.01em] lg:text-[2.125rem]">
              WargaFinance AI menghitung ini tiap hari.
            </h2>
            <p className="mt-3 max-w-[60ch] text-lg text-ink-muted">
              Ketik jualan dan belanja seperti ngobrol. WargaFinance AI mencatatnya dan menghitung untung hari ini.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
              <Link href="/register" className={primaryButton}>
                Daftar gratis
              </Link>
              <button type="button" onClick={openDemo} className={demoButtonOnPaper}>
                Coba akun contoh
              </button>
            </div>
            <p className="mt-2 text-sm text-ink-muted">
              Akun contoh “Ayam Geprek Berkah” sudah berisi data contoh. Tidak perlu daftar.
            </p>
          </div>
          <figure className="flex flex-col gap-2 lg:pt-1">
            <figcaption className="text-sm font-semibold text-ink-muted">Contoh catatan</figcaption>
            <div className="flex justify-end">
              <UserBubble>laku 30 bungkus keripik 300rb</UserBubble>
            </div>
            <ExampleReceipt
              entry={{ deskripsi: "Laku 30 bungkus keripik 300rb", nominal: 300000, tipe: "pemasukan", kategori: "penjualan" }}
            />
          </figure>
        </section>

        {/* Catat: Rp50.000 blue */}
        <section id="catat" aria-labelledby="catat-title" data-tab="catat" className="scroll-mt-4 lg:grid lg:grid-cols-[5fr_7fr]">
          <div className="on-field bg-field text-on-accent">
            <div className="flex flex-col gap-4 px-5 py-10 lg:ml-auto lg:max-w-[536px] lg:px-18 lg:py-20">
              <h2 id="catat-title" className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.01em] lg:text-[2.125rem]">
                Catat cukup diketik
              </h2>
              <p className="text-lg text-on-accent-muted">
                Tulis yang terjadi di warung seperti mengirim pesan. WargaFinance AI membaca uang masuk atau keluar,
                jumlahnya, dan kategorinya, lalu menuliskannya ke buku kas.
              </p>
              <p className="text-lg text-on-accent-muted">
                Salah baca? Setiap catatan bisa diubah atau dibatalkan. Kalau AI sedang tidak tersambung, pencatat cadangan
                di HP tetap mengenali catatan sederhana.
              </p>
            </div>
          </div>
          <div className="px-5 py-8 lg:px-18 lg:py-20">
            <figure className="flex max-w-[560px] flex-col gap-5">
              <figcaption className="text-sm font-semibold text-ink-muted">Contoh obrolan di Catat</figcaption>
              {CATAT_EXAMPLES.map((ex) => (
                <div key={ex.message} className="flex flex-col gap-2">
                  <div className="flex justify-end">
                    <UserBubble>{ex.message}</UserBubble>
                  </div>
                  <ExampleReceipt entry={ex.entry} />
                </div>
              ))}
            </figure>
          </div>
        </section>

        {/* Buku Kas: Rp10.000 purple */}
        <section id="bukukas" aria-labelledby="bukukas-title" data-tab="bukukas" className="scroll-mt-4 lg:grid lg:grid-cols-[5fr_7fr]">
          <div className="on-field bg-field text-on-accent">
            <div className="flex flex-col gap-4 px-5 py-10 lg:ml-auto lg:max-w-[536px] lg:px-18 lg:py-20">
              <h2 id="bukukas-title" className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.01em] lg:text-[2.125rem]">
                Untung hari ini, dibanding target
              </h2>
              <p className="text-lg text-on-accent-muted">
                Saat tutup warung, buka Buku Kas: uang masuk dikurangi uang keluar, dibandingkan dengan target harian yang
                Anda tentukan sendiri. Bisa dilihat untuk hari ini, 7 hari, atau bulan ini.
              </p>
              <div className="mt-4 flex flex-col gap-2">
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
          </div>
          <div className="px-5 py-8 lg:px-18 lg:py-20">
            <div className="flex max-w-[560px] flex-col gap-8">
              <section aria-labelledby="contoh-hitungan-title">
                <h3 id="contoh-hitungan-title" className="text-xl font-bold">
                  Hitungan hari ini <span className="text-base font-semibold text-ink-muted">(contoh)</span>
                </h3>
                <dl className="mt-3">
                  <div className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="text-base">Total Penjualan</dt>
                    <dd className="text-right text-income">
                      <Amount value={EXAMPLE_TOTALS.pemasukan} size="row" signed />
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 border-t border-line py-2.5">
                    <dt className="text-base">Total Pengeluaran</dt>
                    <dd className="text-right text-expense">
                      <Amount value={-EXAMPLE_TOTALS.pengeluaran} size="row" />
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-4 border-t-2 border-ink py-2.5">
                    <dt className="text-base font-bold">Keuntungan Bersih</dt>
                    <dd className="text-right text-ink">
                      <Amount value={EXAMPLE_TOTALS.untungBersih} size="row" />
                    </dd>
                  </div>
                </dl>
              </section>
              <section aria-labelledby="contoh-catatan-title">
                <h3 id="contoh-catatan-title" className="text-xl font-bold">
                  Catatan hari ini <span className="text-base font-semibold text-ink-muted">(contoh)</span>
                </h3>
                <ul className="mt-3 flex flex-col">
                  {EXAMPLE_DAY.map((tx, i) => {
                    const isIncome = tx.tipe === "pemasukan";
                    return (
                      <li
                        key={tx.id}
                        className={`flex items-baseline justify-between gap-4 py-2.5 ${i > 0 ? "border-t border-line" : ""}`}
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
                          className={isIncome ? "text-income" : "text-expense"}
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

        {/* Belajar: the five real lessons */}
        <section id="belajar" aria-labelledby="belajar-title" className={`${container} scroll-mt-4 py-14 lg:py-24`}>
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-x-24">
            <div className="flex flex-col gap-4">
              <h2 id="belajar-title" className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.01em] lg:text-[2.125rem]">
                5 pelajaran usaha gratis
              </h2>
              <p className="text-lg text-ink-muted">
                Tiap pelajaran memakai contoh kasus warung dan ditutup dengan satu soal latihan, seperti soal keripik di
                atas.
              </p>
              <Link href="/register" className={`${primaryButton} self-start`}>
                Daftar gratis untuk mulai belajar
              </Link>
            </div>
            <ul className="flex flex-col rounded-sheet bg-surface-raised px-5">
              {EDUCATION_MODULES.map((m, i) => (
                <li key={m.id} className={`flex flex-col gap-1 py-5 ${i > 0 ? "border-t border-line" : ""}`}>
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
                    <h3 className="text-lg font-bold leading-snug">{m.title}</h3>
                    <span className="shrink-0 text-sm font-semibold text-ink-muted">
                      {m.difficulty} · {m.duration}
                    </span>
                  </div>
                  <p className="text-base text-ink-muted">{m.shortDescription}</p>
                  {m.id === HPP_MODULE.id && (
                    <p className="text-sm font-semibold text-accent-belajar">Soal keripik di atas diambil dari pelajaran ini.</p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Data stays on the phone */}
        <section aria-labelledby="data-title" className={`${container} pb-14 lg:pb-24`}>
          <div className="grid gap-4 border-t border-line pt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-x-24 lg:pt-14">
            <h2 id="data-title" className="text-[1.75rem] font-extrabold leading-tight tracking-[-0.01em] lg:text-[2.125rem]">
              Data di HP-mu
            </h2>
            <div className="flex max-w-[65ch] flex-col gap-3 text-lg">
              <p className="font-semibold">
                Data tersimpan di HP-mu, bukan di server kami. Hanya teks chat yang dikirim untuk dibaca AI.
              </p>
              <p className="text-ink-muted">
                Akun dan buku kas disimpan di browser HP ini. Karena itu, catatan tidak pindah sendiri ke HP lain, dan
                menghapus data browser juga menghapus catatan.
              </p>
              <p className="text-ink-muted">
                Kode WargaFinance AI terbuka untuk dibaca siapa saja (Apache-2.0) di{" "}
                <a
                  href={REPO_URL}
                  className="font-semibold text-accent-catat underline underline-offset-4 hover:text-accent-catat-deep"
                  target="_blank"
                  rel="noreferrer"
                >
                  GitHub
                </a>
                .
              </p>
            </div>
          </div>
        </section>

        {/* Closing: back to the target, in Catat blue */}
        <section aria-labelledby="closing-title" data-tab="catat" className="on-field bg-field text-on-accent">
          <div className={`${container} flex flex-col gap-5 py-14 lg:py-20`}>
            <h2 id="closing-title" className="max-w-[18ch] text-[2rem] font-extrabold leading-[1.1] tracking-[-0.02em] lg:text-[3.25rem]">
              Berapa Target Laba Warung Anda Hari Ini?
            </h2>
            <p className="max-w-[60ch] text-lg text-on-accent-muted">
              Tentukan targetnya, lalu catat jualan pertama hari ini. Daftar gratis, catatannya tersimpan di HP Anda.
            </p>
            <GuillocheLine fill={0} mark={0.8} className="max-w-[560px] text-on-accent" />
            <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/register"
                className="inline-flex h-12 items-center justify-center rounded-control bg-surface-raised px-6 text-base font-semibold text-accent-catat hover:bg-accent-catat-tint"
              >
                Daftar gratis
              </Link>
              <button
                type="button"
                onClick={openDemo}
                className="inline-flex h-12 items-center justify-center rounded-full border-[1.5px] border-on-accent px-6 text-base font-semibold text-on-accent hover:bg-white/15"
              >
                Coba akun contoh
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className={`${container} py-8 text-sm text-ink-muted`}>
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
      </footer>

      {/* Phones: the main action stays in thumb reach */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface-raised px-5 pb-[max(12px,env(safe-area-inset-bottom))] pt-3 motion-safe:transition-[transform,visibility] motion-safe:duration-300 motion-safe:ease-[var(--ease-out-quint)] lg:hidden ${
          heroPassed ? "visible translate-y-0" : "invisible translate-y-full"
        }`}
      >
        <Link href="/register" className={`${primaryButton} w-full`}>
          Daftar gratis
        </Link>
      </div>
    </div>
  );
}
