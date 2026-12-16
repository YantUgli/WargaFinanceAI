"use client";

import React, { useEffect, useId, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, CircleAlert, PlayCircle } from "lucide-react";
import GuillocheLine from "../workspace/GuillocheLine";
import type { Module } from "./types";

export type ModuleView = "detail" | "active-learning";

const primaryButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-control bg-accent-belajar px-5 text-base font-semibold text-on-accent hover:bg-accent-belajar-deep";
const secondaryButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-control border border-line-strong px-5 text-base font-semibold text-ink hover:bg-surface-sunk";

export interface LessonOutlineFieldProps {
  module: Module;
  activeStepIdx: number;
  isPassed?: boolean;
  onBackToDetail: () => void;
  onSelectStep: (idx: number) => void;
  /** "sidebar" matches PanelLayout's left column; "inline" renders a compact card for standalone previews. */
  variant?: "sidebar" | "inline";
}

/**
 * Brown denomination step header and outline shown while reading a lesson or taking its quiz.
 */
export function LessonOutlineField({
  module,
  activeStepIdx,
  isPassed = false,
  onBackToDetail,
  onSelectStep,
  variant = "sidebar",
}: LessonOutlineFieldProps) {
  const [outlineOpen, setOutlineOpen] = useState(false);
  const outlineId = useId();

  const stepCount = module.subMateris.length + 1;
  const safeStepIdx = Math.max(0, Math.min(activeStepIdx, module.subMateris.length));
  const onQuiz = safeStepIdx >= module.subMateris.length;
  const HeadingTag = variant === "sidebar" ? "h1" : "h2";

  const handleSelect = (idx: number) => {
    onSelectStep(idx);
    setOutlineOpen(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={onBackToDetail}
        className="-ml-2 inline-flex h-11 items-center gap-2 self-start rounded-control px-2 text-base font-semibold hover:bg-white/15"
      >
        <ArrowLeft aria-hidden="true" className="h-5 w-5" />
        Kembali ke Detail
      </button>
      <HeadingTag className="text-xl font-bold leading-snug">{module.title || "Judul materi belum diisi"}</HeadingTag>
      <div className="flex flex-col gap-2">
        <p className="text-base text-on-accent-muted">
          {onQuiz ? "Latihan Praktik Terakhir" : `Langkah ${safeStepIdx + 1} dari ${stepCount}`}
        </p>
        <GuillocheLine fill={(safeStepIdx + 1) / stepCount} />
      </div>
      <button
        type="button"
        onClick={() => setOutlineOpen((o) => !o)}
        aria-expanded={outlineOpen}
        aria-controls={outlineId}
        className={`flex h-11 items-center justify-between rounded-control border border-white/50 px-3 text-base font-semibold ${
          variant === "sidebar" ? "lg:hidden" : ""
        }`}
      >
        Daftar materi
        <ChevronDown
          aria-hidden="true"
          className={`h-5 w-5 motion-safe:transition-transform ${outlineOpen ? "rotate-180" : ""}`}
        />
      </button>
      <nav
        id={outlineId}
        aria-label="Daftar materi"
        className={`${outlineOpen ? "block" : "hidden"} ${variant === "sidebar" ? "lg:block" : ""}`}
      >
        <ol className="flex flex-col gap-1">
          {module.subMateris.map((sub, idx) => {
            const isCurrent = safeStepIdx === idx;
            const isDone = idx < safeStepIdx;
            return (
              <li key={idx}>
                <button
                  type="button"
                  onClick={() => handleSelect(idx)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`flex min-h-11 w-full items-start gap-3 rounded-control px-3 py-2.5 text-left text-base ${
                    isCurrent ? "bg-surface-raised font-semibold text-accent-belajar-deep" : "hover:bg-white/15"
                  }`}
                >
                  <span className="amount w-5 shrink-0 text-amount-note">
                    {isDone ? <Check aria-label="Selesai" className="h-5 w-5" /> : idx + 1}
                  </span>
                  <span>{sub.title || `Bagian materi ${idx + 1}`}</span>
                </button>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => handleSelect(module.subMateris.length)}
              aria-current={onQuiz ? "step" : undefined}
              className={`flex min-h-11 w-full items-start gap-3 rounded-control px-3 py-2.5 text-left text-base ${
                onQuiz ? "bg-surface-raised font-semibold text-accent-belajar-deep" : "hover:bg-white/15"
              }`}
            >
              <span className="amount w-5 shrink-0 text-amount-note">
                {isPassed ? <Check aria-label="Lulus" className="h-5 w-5" /> : stepCount}
              </span>
              <span>Latihan Studi Kasus</span>
            </button>
          </li>
        </ol>
        <p className="mt-4 text-sm text-on-accent-muted">Lulus Kuis = Klaim Lencana Usaha</p>
      </nav>
    </div>
  );
}

export interface ModuleDetailProps {
  module: Module;
  isPassed?: boolean;
  onQuizPass?: (moduleId: string) => void;
  onBack?: () => void;
  /** Optional controlled view mode (used by EducationList so PanelLayout can swap its side field). */
  view?: ModuleView;
  onViewChange?: (view: ModuleView) => void;
  /** Optional controlled step index (synced with LessonOutlineField when rendered outside ModuleDetail). */
  stepIndex?: number;
  onStepChange?: (index: number) => void;
  /** Renders the brown step header inline in active-learning view (default true). */
  standalone?: boolean;
}

/**
 * Read-only lesson overview, step-by-step sub-materi reader, and interactive practice quiz.
 * Shared by Belajar (`EducationList`) and the admin lesson preview (`LessonPreview`).
 */
export default function ModuleDetail({
  module,
  isPassed = false,
  onQuizPass,
  onBack,
  view,
  onViewChange,
  stepIndex,
  onStepChange,
  standalone = true,
}: ModuleDetailProps) {
  const [internalView, setInternalView] = useState<ModuleView>("detail");
  const [internalStepIdx, setInternalStepIdx] = useState(0);
  const [selectedYt, setSelectedYt] = useState<string | null>(null);
  const [selectedAns, setSelectedAns] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const quizName = useId();

  const currentView = view ?? internalView;
  const rawStepIdx = stepIndex ?? internalStepIdx;
  const safeStepIdx = Math.max(0, Math.min(rawStepIdx, module.subMateris.length));

  const setCurrentView = (next: ModuleView) => {
    if (onViewChange) {
      onViewChange(next);
    } else {
      setInternalView(next);
    }
  };

  const setCurrentStep = (next: number) => {
    if (onStepChange) {
      onStepChange(next);
    } else {
      setInternalStepIdx(next);
    }
  };

  const resetQuiz = () => {
    setSelectedAns(null);
    setQuizSubmitted(false);
  };

  useEffect(() => {
    setSelectedAns(null);
    setQuizSubmitted(false);
  }, [safeStepIdx, module.id]);

  useEffect(() => {
    setSelectedYt(null);
  }, [module.id, module.youtubeId]);

  const options = module.practiceScenario.options;
  const validSelectedAns = selectedAns !== null && selectedAns < options.length ? selectedAns : null;
  const onQuiz = safeStepIdx >= module.subMateris.length;
  const quizCorrect = validSelectedAns !== null && validSelectedAns === module.practiceScenario.correctIndex;
  const sub = module.subMateris[safeStepIdx];

  const startLearning = () => {
    setCurrentStep(0);
    setCurrentView("active-learning");
    resetQuiz();
    setSelectedYt(null);
  };

  const goToStep = (idx: number) => {
    setCurrentStep(idx);
    resetQuiz();
  };

  const handleSubmitQuiz = () => {
    if (validSelectedAns === null) return;
    setQuizSubmitted(true);
    if (validSelectedAns === module.practiceScenario.correctIndex) {
      onQuizPass?.(module.id);
    }
  };

  const detailContainerClass = standalone
    ? "mx-auto flex max-w-3xl flex-col gap-6"
    : "mx-auto flex max-w-3xl flex-col gap-6 px-4 pb-10 pt-4 lg:px-10 lg:pt-8";

  const lessonContainerClass = standalone
    ? "mx-auto flex max-w-3xl flex-col gap-6"
    : "mx-auto flex max-w-3xl flex-col gap-6 px-4 pb-10 pt-6 lg:px-10 lg:pt-8";

  if (currentView === "detail") {
    return (
      <div className={detailContainerClass}>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="-ml-2 inline-flex h-11 items-center gap-2 self-start rounded-control px-2 text-base font-semibold text-accent-belajar hover:bg-accent-belajar-tint"
          >
            <ArrowLeft aria-hidden="true" className="h-5 w-5" />
            Kembali ke Katalog Kelas
          </button>
        )}
        <div className="flex flex-col gap-2">
          <p className="text-sm text-ink-muted">
            {module.difficulty} · {module.duration || "Durasi belum diisi"} Total Belajar
          </p>
          <h2 className="text-2xl font-bold leading-tight">{module.title || "Judul materi belum diisi"}</h2>
          <p className="max-w-[65ch] text-base leading-relaxed">
            {module.description || "Penjelasan materi belum diisi."}
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <section aria-labelledby="capaian-title">
            <h3 id="capaian-title" className="text-lg font-bold">
              Target Capaian Belajar
            </h3>
            {module.targetCapaian.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">Belum ada target capaian.</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-2">
                {module.targetCapaian.map((item, index) => (
                  <li key={index} className="flex items-start gap-2 text-base">
                    <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-income" />
                    <span>{item || "Target belum diisi"}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section aria-labelledby="urutan-title">
            <h3 id="urutan-title" className="text-lg font-bold">
              Urutan Materi
            </h3>
            {module.learningPath.length === 0 ? (
              <p className="mt-2 text-sm text-ink-muted">Belum ada urutan materi.</p>
            ) : (
              <ol className="mt-2 flex flex-col gap-2">
                {module.learningPath.map((step, index) => (
                  <li key={index} className="flex items-baseline gap-3 text-base">
                    <span className="amount w-5 shrink-0 text-amount-note text-accent-belajar">{index + 1}</span>
                    <span>{step || "Langkah belum diisi"}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
        <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-base">
            <span className="text-ink-muted">Status Progres Anda: </span>
            <span className="font-semibold">
              {isPassed ? `Lulus kuis · Lencana ${module.badgeName}` : "Belum lulus kuis"}
            </span>
          </p>
          <button type="button" onClick={startLearning} className={primaryButton}>
            Belajar Sekarang
            <ArrowRight aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={lessonContainerClass}>
      {standalone && (
        <div className="on-field rounded-sheet bg-field p-5 text-on-accent">
          <LessonOutlineField
            module={module}
            activeStepIdx={safeStepIdx}
            isPassed={isPassed}
            onBackToDetail={() => setCurrentView("detail")}
            onSelectStep={goToStep}
            variant="inline"
          />
        </div>
      )}

      {!onQuiz && sub ? (
        <article aria-labelledby="materi-title" className="flex flex-col gap-4">
          <h2 id="materi-title" className="text-2xl font-bold leading-tight">
            {sub.title || `Bagian materi ${safeStepIdx + 1}`}
          </h2>
          <p className="max-w-[65ch] text-lg leading-relaxed text-ink-muted">
            {sub.shortIntro || "Pengantar bagian materi belum diisi."}
          </p>
          <div className="max-w-[65ch] whitespace-pre-wrap text-base leading-relaxed">
            {sub.body || "Isi bagian materi belum diisi."}
          </div>

          {module.youtubeId && safeStepIdx === 0 && (
            <section aria-labelledby="video-title" className="flex max-w-xl flex-col gap-3 rounded-sheet bg-surface-raised p-4">
              <div>
                <h3 id="video-title" className="text-base font-bold">
                  {module.youtubeTitle}
                </h3>
                <p className="text-sm text-ink-muted">Video tutorial terpilih dari kreator keuangan digital</p>
              </div>
              {selectedYt ? (
                <div className="relative h-0 overflow-hidden rounded-control pb-[56.25%]">
                  <iframe
                    src={
                      module.youtubeId.includes("?")
                        ? `https://www.youtube.com/embed/${module.youtubeId}&autoplay=1`
                        : `https://www.youtube.com/embed/${module.youtubeId}?autoplay=1`
                    }
                    title={module.youtubeTitle || "Video tutorial"}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="absolute left-0 top-0 h-full w-full border-0"
                  />
                </div>
              ) : (
                <button type="button" onClick={() => setSelectedYt(module.youtubeId!)} className={secondaryButton}>
                  <PlayCircle aria-hidden="true" className="h-5 w-5" />
                  Tonton Video Tutorial Kelas
                </button>
              )}
            </section>
          )}
        </article>
      ) : (
        <article aria-labelledby="kuis-title" className="flex flex-col gap-4">
          <h2 id="kuis-title" className="text-2xl font-bold leading-tight">
            {module.practiceScenario.title || "Latihan Praktik"}
          </h2>
          <p className="max-w-[65ch] rounded-sheet bg-surface-sunk p-4 text-base leading-relaxed">
            {module.practiceScenario.instructions || "Petunjuk latihan belum diisi."}
          </p>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-lg font-bold">
              {module.practiceScenario.question || "Pertanyaan latihan belum diisi."}
            </legend>
            {options.map((opt, oIdx) => {
              const isSelected = validSelectedAns === oIdx;
              const isCorrectOption = oIdx === module.practiceScenario.correctIndex;
              const state = !quizSubmitted
                ? isSelected
                  ? "border-accent-belajar bg-accent-belajar-tint"
                  : "border-line-strong bg-surface-raised hover:border-accent-belajar"
                : isCorrectOption
                  ? "border-income bg-income-tint"
                  : isSelected
                    ? "border-expense bg-expense-tint"
                    : "border-line bg-surface-raised text-ink-muted";
              return (
                <label
                  key={oIdx}
                  className={`flex min-h-12 items-start gap-3 rounded-control border-[1.5px] p-4 text-base has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${state}`}
                >
                  <input
                    type="radio"
                    name={quizName}
                    value={oIdx}
                    checked={isSelected}
                    disabled={quizSubmitted}
                    onChange={() => setSelectedAns(oIdx)}
                    className="mt-1 h-5 w-5 shrink-0 accent-[var(--color-accent-belajar)]"
                  />
                  <span className="flex-1">
                    <span className="font-bold">{String.fromCharCode(65 + oIdx)}.</span> {opt || `Pilihan ${oIdx + 1}`}
                  </span>
                  {quizSubmitted && isCorrectOption && (
                    <Check aria-label="Jawaban benar" className="mt-0.5 h-5 w-5 shrink-0 text-income" />
                  )}
                  {quizSubmitted && isSelected && !isCorrectOption && (
                    <CircleAlert aria-label="Jawaban Anda" className="mt-0.5 h-5 w-5 shrink-0 text-expense" />
                  )}
                </label>
              );
            })}
          </fieldset>

          {quizSubmitted && (
            <div role="status" className={`rounded-sheet p-4 ${quizCorrect ? "bg-income-tint" : "bg-expense-tint"}`}>
              <p className={`text-lg font-bold ${quizCorrect ? "text-income" : "text-expense"}`}>
                {quizCorrect ? "Jawaban Anda Benar!" : "Ups, Jawaban Kurang Tepat. Mari Coba Lagi!"}
              </p>
              {quizCorrect && (
                <p className="mt-1 text-base leading-relaxed">{module.practiceScenario.explanation}</p>
              )}
            </div>
          )}
        </article>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <button
          type="button"
          onClick={() => goToStep(safeStepIdx - 1)}
          disabled={safeStepIdx === 0}
          className={`${secondaryButton} disabled:invisible`}
        >
          <ArrowLeft aria-hidden="true" className="h-5 w-5" />
          Kembali
        </button>
        {!onQuiz ? (
          <button type="button" onClick={() => goToStep(safeStepIdx + 1)} className={primaryButton}>
            Selanjutnya
            <ArrowRight aria-hidden="true" className="h-5 w-5" />
          </button>
        ) : !quizSubmitted ? (
          <button
            type="button"
            onClick={handleSubmitQuiz}
            disabled={validSelectedAns === null}
            className={`${primaryButton} disabled:bg-surface-sunk disabled:text-ink-muted`}
          >
            Kirim Jawaban
          </button>
        ) : quizCorrect ? (
          <button
            type="button"
            onClick={() => {
              resetQuiz();
              if (onBack) {
                onBack();
              } else {
                setCurrentStep(0);
                setCurrentView("detail");
              }
            }}
            className={primaryButton}
          >
            {onBack ? "Selesai, Kembali ke Katalog" : "Selesai, Kembali ke Detail"}
          </button>
        ) : (
          <button type="button" onClick={resetQuiz} className={primaryButton}>
            Coba Lagi
          </button>
        )}
      </div>
    </div>
  );
}
