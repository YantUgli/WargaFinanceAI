"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, Check, Search } from "lucide-react";
import { useChatStore } from "../chat/chatStore";
import { computeTotals } from "@/lib/ledger";
import { consecutiveDays, localISODate } from "@/lib/period";
import { userKey, readJSON } from "@/lib/userStorage";
import PanelLayout from "../workspace/PanelLayout";
import GuillocheLine from "../workspace/GuillocheLine";
import { BUNDLED_MODULES } from "@/lib/lessons/bundled";
import { useLessons } from "@/lib/lessons/useLessons";
import ModuleDetail, { LessonOutlineField } from "./ModuleDetail";
import type { Module } from "./types";

export type { Module, SubMateri } from "./types";
export { BUNDLED_MODULES };
export const EDUCATION_MODULES = BUNDLED_MODULES;

const LEGACY_QUIZ_KEY = "wargafinance_quizzes_completed";
const DIFFICULTIES = ["Semua", "Pemula", "Menengah", "Lanjutan"] as const;
type Difficulty = (typeof DIFFICULTIES)[number];
type ViewState = "catalog" | "detail" | "active-learning";

// Learning progress is stored per account, like the cash book
function useLearningProgress(email: string | null, isDemo: boolean) {
  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const [days, setDays] = useState<string[]>([]);

  useEffect(() => {
    if (!email || typeof window === "undefined") return;
    const quizKey = userKey(email, "quizzes");
    let saved = readJSON<Record<string, boolean> | null>(localStorage, quizKey, null);
    // Older versions kept one device-wide record; only the demo account inherits it
    if (!saved && isDemo) saved = readJSON<Record<string, boolean>>(localStorage, LEGACY_QUIZ_KEY, {});
    setCompleted(saved && typeof saved === "object" ? saved : {});
    const savedDays = readJSON<string[]>(localStorage, userKey(email, "learning_days"), []);
    setDays(Array.isArray(savedDays) ? savedDays : []);
  }, [email, isDemo]);

  const markPassed = (moduleId: string) => {
    if (!email) return;
    const today = localISODate();
    const nextCompleted = { ...completed, [moduleId]: true };
    const nextDays = days.includes(today) ? days : [...days, today];
    setCompleted(nextCompleted);
    setDays(nextDays);
    localStorage.setItem(userKey(email, "quizzes"), JSON.stringify(nextCompleted));
    localStorage.setItem(userKey(email, "learning_days"), JSON.stringify(nextDays));
  };

  return { completed, days, markPassed };
}

export default function EducationList() {
  const { transactions, user } = useChatStore();
  const isDemo = Boolean(user?.isDemo);
  const { completed: completedQuizzes, days: learningDays, markPassed } = useLearningProgress(user?.email ?? null, isDemo);
  const { modules, segmentsById, source } = useLessons();
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const [viewState, setViewState] = useState<ViewState>("catalog");
  const [selectedModuleId, setSelectedModuleId] = useState<string>("lit-dasar");
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDiff, setSelectedDiff] = useState<Difficulty>("Semua");

  // Business figures only: capital injections and prive are not income/costs
  const { pemasukan: totalPemasukanVal, pengeluaran: totalPengeluaranVal } = computeTotals(transactions);

  // Rule-based suggestion from the owner's own cash book
  const getRecommendation = () => {
    if (transactions.length === 0) {
      return {
        moduleSuggestId: "lit-dasar",
        reason: "Belum mendeteksi pembukuan aktif. Modul Literasi Keuangan Dasar direkomendasikan untuk menata pondasi toko perdana!",
      };
    }
    const ratio = totalPengeluaranVal / (totalPemasukanVal || 1);
    if (ratio > 0.8) {
      return {
        moduleSuggestId: "cash-flow",
        reason: "Pengeluaran Anda tinggi dan uang kas bisa cepat menipis. Pelajari 'Mengatur Uang Masuk dan Keluar' supaya uang warung tidak bocor.",
      };
    }
    const bahanBakuSum = transactions
      .filter((tx) => tx.kategori === "bahan_baku" || tx.kategori === "belanja_bahan")
      .reduce((s, tx) => s + tx.nominal, 0);
    if (bahanBakuSum > totalPemasukanVal * 0.4) {
      return {
        moduleSuggestId: "harga-jual",
        reason: "Biaya bahan baku memakan porsi besar. Pelajari 'Penetapan Harga Jual & HPP' supaya harga jual Anda tetap memberi untung.",
      };
    }
    if (transactions.length > 5 && totalPemasukanVal > 1000000) {
      return {
        moduleSuggestId: "scale-up",
        reason: "Warung Anda jalan stabil. Kalau ingin membuka warung kedua, pelajari 'Buka Cabang Baru'.",
      };
    }
    return {
      moduleSuggestId: "legalisasi",
      reason: "Catatan keuangan Anda sudah rapi. Pelajari 'Izin Usaha dan Pinjaman Modal' untuk mengurus NIB dan mengenal KUR.",
    };
  };

  const recommendation = getRecommendation();
  const recommendedModule = modules.find((m) => m.id === recommendation.moduleSuggestId);
  const currentModule = modules.find((m) => m.id === selectedModuleId) || modules[0];

  const totalModules = modules.length;
  const finishedCount = modules.filter((m) => completedQuizzes[m.id]).length;
  const progressFill = totalModules > 0 ? finishedCount / totalModules : 0;
  const streak = consecutiveDays(learningDays, localISODate());
  const userCategory = user?.category?.trim() ?? "";

  const openModule = (id: string, state: ViewState = "detail") => {
    setSelectedModuleId(id);
    setViewState(state);
    setActiveStepIdx(0);
  };

  const goToStep = (idx: number) => {
    setActiveStepIdx(idx);
  };

  const filteredModules = modules.filter((m) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
    return matchesSearch && (selectedDiff === "Semua" || m.difficulty === selectedDiff);
  });

  const primaryButton =
    "inline-flex h-12 items-center justify-center gap-2 rounded-control bg-accent-belajar px-5 text-base font-semibold text-on-accent hover:bg-accent-belajar-deep";

  // ---------- Field (brown denomination) ----------
  const catalogField = (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold leading-tight">Edukasi Bisnis Warga</h1>
      <p className="text-base text-on-accent-muted">
        Belajar pelan-pelan, satu pelajaran sehari. Lulus kuisnya, lalu kumpulkan lencana untuk usaha Anda.
      </p>
      <div className="flex flex-col gap-2 border-t border-white/25 pt-4">
        <p className="flex items-baseline justify-between gap-3 text-base">
          <span className="text-on-accent-muted">Progres belajar</span>
          <span>
            <span className="amount text-amount-note">
              {finishedCount} / {totalModules}
            </span>{" "}
            lulus
          </span>
        </p>
        <GuillocheLine fill={progressFill} />
        <p className="flex items-baseline justify-between gap-3 text-base">
          <span className="text-on-accent-muted">Hari belajar berturut-turut</span>
          <span>
            <span className="amount text-amount-note">{streak}</span> hari
          </span>
        </p>
      </div>
    </div>
  );

  const lessonField = (
    <LessonOutlineField
      module={currentModule}
      activeStepIdx={activeStepIdx}
      isPassed={!!completedQuizzes[currentModule.id]}
      onBackToDetail={() => setViewState("detail")}
      onSelectStep={goToStep}
      variant="sidebar"
    />
  );

  // ---------- Content ----------
  const catalog = (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-4 pb-10 pt-6 lg:px-10 lg:pt-8">
      {!isOnline && (source === "cache" || source === "bundled") && (
        <p role="status" className="text-sm text-ink-muted">
          Sedang offline. Materi yang tampil adalah simpanan terakhir di HP ini.
        </p>
      )}
      {recommendedModule && (
        <section aria-labelledby="rekomendasi-title" className="flex flex-col gap-3 rounded-sheet bg-accent-belajar-tint p-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="rekomendasi-title" className="text-lg font-bold text-accent-belajar-deep">
              Rekomendasi Jalur Belajar Personal
            </h2>
            <p className="mt-1 max-w-[60ch] text-base">{recommendation.reason}</p>
          </div>
          <button type="button" onClick={() => openModule(recommendedModule.id)} className={`${primaryButton} shrink-0`}>
            Pelajari Sekarang
            <ArrowRight aria-hidden="true" className="h-5 w-5" />
          </button>
        </section>
      )}

      <section aria-labelledby="katalog-title" className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 id="katalog-title" className="text-xl font-bold">
            Daftar pelajaran
          </h2>
          <div className="relative sm:w-64">
            <label htmlFor="cari-materi" className="sr-only">
              Cari materi belajar
            </label>
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
            <input
              id="cari-materi"
              type="search"
              placeholder="Cari materi belajar..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-12 w-full rounded-control border-[1.5px] border-line-strong bg-surface-raised pl-10 pr-3 text-base outline-none focus:border-accent-belajar"
            />
          </div>
        </div>
        <div role="group" aria-label="Tingkat kesulitan" className="flex flex-wrap gap-2">
          {DIFFICULTIES.map((diff) => (
            <button
              key={diff}
              type="button"
              aria-pressed={selectedDiff === diff}
              onClick={() => setSelectedDiff(diff)}
              className={`h-10 rounded-full px-4 text-sm font-semibold ${
                selectedDiff === diff
                  ? "bg-accent-belajar text-on-accent"
                  : "border border-line-strong bg-surface-raised text-ink hover:border-accent-belajar"
              }`}
            >
              {diff}
            </button>
          ))}
        </div>

        {filteredModules.length === 0 ? (
          <p className="rounded-sheet bg-surface-raised p-6 text-base text-ink-muted">Tidak menemukan materi pembelajaran yang cocok.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredModules.map((m) => {
              const isCompleted = !!completedQuizzes[m.id];
              const segments = segmentsById[m.id] ?? [];
              const isSegmentMatch = Boolean(userCategory) && segments.includes(userCategory);
              return (
                <li key={m.id} id={`module-card-${m.id}`} className="relative flex flex-col gap-2 rounded-sheet bg-surface-raised p-5 hover:bg-accent-belajar-tint">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm text-ink-muted">
                      {m.difficulty} · {m.duration}
                    </p>
                    {isSegmentMatch && (
                      <span className="rounded-full bg-accent-belajar-tint px-2.5 py-0.5 text-xs font-semibold text-accent-belajar-deep">
                        Cocok untuk usaha Anda
                      </span>
                    )}
                  </div>
                  <h3 className="text-lg font-bold leading-snug">
                    <button
                      type="button"
                      onClick={() => openModule(m.id)}
                      className="text-left after:absolute after:inset-0 after:rounded-sheet after:content-[''] focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-ink"
                    >
                      {m.title}
                    </button>
                  </h3>
                  <p className="text-base text-ink-muted">{m.shortDescription}</p>
                  <p className="mt-auto flex items-center justify-between gap-3 pt-2 text-sm font-semibold">
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1.5 text-income">
                        <Check aria-hidden="true" className="h-4 w-4" />
                        Selesai · Lencana {m.badgeName}
                      </span>
                    ) : null}
                    <span aria-hidden="true" className="ml-auto inline-flex items-center gap-1 text-accent-belajar">
                      Detail Materi
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );

  return (
    <PanelLayout
      mode="page"
      fieldLabel={viewState === "active-learning" ? "Materi berjalan" : "Progres belajar"}
      field={viewState === "active-learning" ? lessonField : catalogField}
    >
      {viewState === "catalog" ? (
        catalog
      ) : (
        <ModuleDetail
          key={currentModule.id}
          module={currentModule}
          isPassed={!!completedQuizzes[currentModule.id]}
          onQuizPass={markPassed}
          onBack={() => setViewState("catalog")}
          view={viewState === "active-learning" ? "active-learning" : "detail"}
          onViewChange={setViewState}
          stepIndex={activeStepIdx}
          onStepChange={setActiveStepIdx}
          standalone={false}
        />
      )}
    </PanelLayout>
  );
}
