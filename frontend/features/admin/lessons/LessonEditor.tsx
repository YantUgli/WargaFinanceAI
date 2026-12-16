"use client";

import React, { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from "lucide-react";
import type { Module } from "@/features/education/types";
import { BUSINESS_SEGMENTS } from "@/lib/lessons/segments";
import { localISODate } from "@/lib/period";
import type { LessonFormErrors, LessonFormState, LessonMetaState } from "./lessonForm";
import { isHttpUrl, parseCalendarISODate, parseSourceLines } from "./lessonStatus";

export interface LessonEditorProps {
  isNew: boolean;
  form: LessonFormState;
  meta: LessonMetaState;
  errors: LessonFormErrors;
  triedSave: boolean;
  savingDraft: boolean;
  savingMeta: boolean;
  hasUnsavedMetaEdits: boolean;
  saveError: string;
  saveSuccess: string;
  metaError: string;
  metaSuccess: string;
  onFormChange: (updater: (prev: LessonFormState) => LessonFormState, options?: { contentEdited?: boolean }) => void;
  onMetaChange: (updater: (prev: LessonMetaState) => LessonMetaState) => void;
  onSaveDraft: () => Promise<void>;
  onSaveMeta: () => Promise<void>;
}

const inputClass =
  "h-12 w-full rounded-control border-[1.5px] border-line-strong bg-surface-raised px-4 text-base text-ink outline-none focus:border-accent-catat";
const textareaClass =
  "w-full rounded-control border-[1.5px] border-line-strong bg-surface-raised px-4 py-3 text-base text-ink outline-none focus:border-accent-catat";
const labelClass = "mb-1.5 block text-sm font-semibold text-ink";
const cardClass = "flex flex-col gap-4 rounded-sheet bg-surface-raised p-5 sm:p-6";
const smallButtonClass =
  "inline-flex h-11 items-center justify-center gap-1.5 rounded-control border-[1.5px] border-line-strong bg-surface-raised px-3 text-sm font-semibold text-ink hover:border-accent-catat hover:bg-accent-catat-tint hover:text-accent-catat disabled:border-line disabled:bg-surface-sunk disabled:text-ink-muted";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-sm font-medium text-expense">
      {message}
    </p>
  );
}

/**
 * Structured form for creating or editing a lesson (meta, Module content, and version metadata).
 */
export default function LessonEditor({
  isNew,
  form,
  meta,
  errors,
  triedSave,
  savingDraft,
  savingMeta,
  hasUnsavedMetaEdits,
  saveError,
  saveSuccess,
  metaError,
  metaSuccess,
  onFormChange,
  onMetaChange,
  onSaveDraft,
  onSaveMeta,
}: LessonEditorProps) {
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const markTouched = (key: string) => setTouched((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  const showError = (key: string, msg?: string) => (triedSave || touched[key] ? msg : undefined);

  const today = localISODate();
  const parsedSources = parseSourceLines(form.sourcesText);
  const invalidSourceLines = parsedSources.filter((line) => !isHttpUrl(line));
  const sourceFormatHint =
    invalidSourceLines.length > 0
      ? `Tautan ini belum diawali http:// atau https://: ${invalidSourceLines[0]}`
      : undefined;

  const checkedMs = form.checkedAt ? parseCalendarISODate(form.checkedAt) : null;
  const todayMs = parseCalendarISODate(today);
  const futureDateHint =
    checkedMs !== null && todayMs !== null && checkedMs > todayMs
      ? "Tanggal cek fakta tidak boleh di masa depan."
      : undefined;

  const updateSubMateri = (index: number, patch: Partial<LessonFormState["subMateris"][number]>) => {
    onFormChange(
      (prev) => ({
        ...prev,
        subMateris: prev.subMateris.map((sub, i) => (i === index ? { ...sub, ...patch } : sub)),
      }),
      { contentEdited: true },
    );
  };

  const moveSubMateri = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    onFormChange(
      (prev) => {
        if (target < 0 || target >= prev.subMateris.length) return prev;
        const next = [...prev.subMateris];
        const [item] = next.splice(index, 1);
        next.splice(target, 0, item);
        return { ...prev, subMateris: next };
      },
      { contentEdited: true },
    );
  };

  const removeSubMateri = (index: number) => {
    onFormChange(
      (prev) => {
        if (prev.subMateris.length <= 1) return prev;
        return {
          ...prev,
          subMateris: prev.subMateris.filter((_, i) => i !== index),
        };
      },
      { contentEdited: true },
    );
  };

  const addSubMateri = () => {
    onFormChange(
      (prev) => ({
        ...prev,
        subMateris: [...prev.subMateris, { title: "", shortIntro: "", body: "" }],
      }),
      { contentEdited: true },
    );
  };

  const updateStringList = (field: "targetCapaian" | "learningPath", index: number, value: string) => {
    onFormChange(
      (prev) => ({
        ...prev,
        [field]: prev[field].map((item, i) => (i === index ? value : item)),
      }),
      { contentEdited: true },
    );
  };

  const removeStringListItem = (field: "targetCapaian" | "learningPath", index: number) => {
    onFormChange(
      (prev) => ({
        ...prev,
        [field]: prev[field].filter((_, i) => i !== index),
      }),
      { contentEdited: true },
    );
  };

  const addStringListItem = (field: "targetCapaian" | "learningPath") => {
    onFormChange(
      (prev) => ({
        ...prev,
        [field]: [...prev[field], ""],
      }),
      { contentEdited: true },
    );
  };

  const updateOption = (index: number, value: string) => {
    onFormChange(
      (prev) => ({
        ...prev,
        practiceScenario: {
          ...prev.practiceScenario,
          options: prev.practiceScenario.options.map((opt, i) => (i === index ? value : opt)),
        },
      }),
      { contentEdited: true },
    );
  };

  const addOption = () => {
    onFormChange(
      (prev) => {
        if (prev.practiceScenario.options.length >= 6) return prev;
        return {
          ...prev,
          practiceScenario: {
            ...prev.practiceScenario,
            options: [...prev.practiceScenario.options, ""],
          },
        };
      },
      { contentEdited: true },
    );
  };

  const removeOption = (index: number) => {
    onFormChange(
      (prev) => {
        const opts = prev.practiceScenario.options;
        if (opts.length <= 2) return prev;
        const nextOpts = opts.filter((_, i) => i !== index);
        let nextCorrect = prev.practiceScenario.correctIndex;
        if (index === nextCorrect) {
          nextCorrect = 0;
        } else if (index < nextCorrect) {
          nextCorrect -= 1;
        }
        nextCorrect = Math.max(0, Math.min(nextCorrect, nextOpts.length - 1));
        return {
          ...prev,
          practiceScenario: {
            ...prev.practiceScenario,
            options: nextOpts,
            correctIndex: nextCorrect,
          },
        };
      },
      { contentEdited: true },
    );
  };

  const toggleSegment = (segment: string) => {
    onMetaChange((prev) => {
      const exists = prev.segments.includes(segment);
      return {
        ...prev,
        segments: exists ? prev.segments.filter((s) => s !== segment) : [...prev.segments, segment],
      };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void onSaveDraft();
  };

  const slugErr = showError("slug", errors.slug);
  const sortErr = showError("sortOrder", errors.sortOrder);
  const titleErr = showError("title", errors.title);
  const badgeErr = showError("badgeName", errors.badgeName);
  const durationErr = showError("duration", errors.duration);
  const diffErr = showError("difficulty", errors.difficulty);
  const shortDescErr = showError("shortDescription", errors.shortDescription);
  const descErr = showError("description", errors.description);
  const capaianErr = showError("targetCapaian", errors.targetCapaian);
  const pathErr = showError("learningPath", errors.learningPath);
  const ytIdErr = showError("youtubeId", errors.youtubeId);
  const ytTitleErr = showError("youtubeTitle", errors.youtubeTitle);
  const ytPairErr = showError("youtubePair", errors.youtubePair);
  const psTitleErr = showError("practiceTitle", errors.practiceTitle);
  const psInstErr = showError("practiceInstructions", errors.practiceInstructions);
  const psQuestErr = showError("practiceQuestion", errors.practiceQuestion);
  const psOptErr = showError("practiceOptions", errors.practiceOptions);
  const psCorrectErr = showError("practiceCorrectIndex", errors.practiceCorrectIndex);
  const psExpErr = showError("practiceExplanation", errors.practiceExplanation);
  const noteErr = showError("note", errors.note);

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      {/* 1. Lesson identity & meta */}
      <section aria-labelledby="meta-section-title" className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="meta-section-title" className="text-lg font-bold text-ink">
            Pengaturan Materi
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
          <div>
            <label htmlFor="lesson-slug" className={labelClass}>
              Kode alamat materi (ID)
            </label>
            <input
              id="lesson-slug"
              type="text"
              value={form.id}
              readOnly={!isNew}
              disabled={!isNew}
              placeholder="Contoh: modal-dagang"
              onChange={(e) => {
                const value = e.target.value;
                onFormChange((prev) => ({ ...prev, id: value }), { contentEdited: true });
              }}
              onBlur={() => markTouched("slug")}
              aria-invalid={slugErr ? true : undefined}
              aria-describedby={slugErr ? "lesson-slug-err" : "lesson-slug-help"}
              className={`${inputClass} ${!isNew ? "bg-surface-sunk text-ink-muted" : ""}`}
            />
            <p id="lesson-slug-help" className="mt-1 text-xs text-ink-muted">
              {isNew
                ? "Huruf kecil, angka, dan tanda hubung (3–40 karakter). Tidak bisa diubah setelah disimpan."
                : "Kode materi tetap dan tidak dapat diubah."}
            </p>
            <FieldError id="lesson-slug-err" message={slugErr} />
          </div>

          <div>
            <label htmlFor="lesson-sort-order" className={labelClass}>
              Urutan tampil
            </label>
            <input
              id="lesson-sort-order"
              type="number"
              min={0}
              step={1}
              value={meta.sortOrder}
              onChange={(e) => onMetaChange((prev) => ({ ...prev, sortOrder: e.target.value }))}
              onBlur={() => markTouched("sortOrder")}
              aria-invalid={sortErr ? true : undefined}
              aria-describedby={sortErr ? "lesson-sort-err" : undefined}
              className={inputClass}
            />
            <FieldError id="lesson-sort-err" message={sortErr} />
          </div>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className={labelClass}>Cocok untuk jenis usaha (opsional)</legend>
          <p className="text-sm text-ink-muted">
            Jika tidak ada yang dipilih, materi dianggap cocok untuk semua pemilik warung.
          </p>
          <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {BUSINESS_SEGMENTS.map((seg) => {
              const checked = meta.segments.includes(seg);
              return (
                <label
                  key={seg}
                  className={`flex min-h-11 items-center gap-3 rounded-control border-[1.5px] px-3 py-2 text-sm font-medium ${
                    checked
                      ? "border-accent-catat bg-accent-catat-tint text-ink"
                      : "border-line-strong bg-surface-raised text-ink hover:border-accent-catat"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleSegment(seg)}
                    className="h-5 w-5 shrink-0 accent-[var(--color-accent-catat)]"
                  />
                  <span>{seg}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {!isNew && (
          <div className="flex flex-col gap-2 border-t border-line pt-4">
            {metaError && (
              <p role="alert" className="rounded-control bg-expense-tint px-3.5 py-2.5 text-sm text-expense">
                {metaError}
              </p>
            )}
            {metaSuccess && (
              <p role="status" className="rounded-control bg-income-tint px-3.5 py-2.5 text-sm text-income">
                {metaSuccess}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm text-ink-muted">
                {hasUnsavedMetaEdits
                  ? "Urutan atau jenis usaha berubah. Simpan pengaturan tanpa membuat versi baru."
                  : "Urutan dan jenis usaha sudah tersimpan."}
              </span>
              <button
                type="button"
                disabled={!hasUnsavedMetaEdits || savingMeta || Boolean(errors.sortOrder)}
                onClick={() => void onSaveMeta()}
                className={smallButtonClass}
              >
                <Save aria-hidden="true" className="h-4 w-4" />
                {savingMeta ? "Menyimpan..." : "Simpan urutan & segmen"}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 2. Overview fields */}
      <section aria-labelledby="info-section-title" className={cardClass}>
        <h2 id="info-section-title" className="text-lg font-bold text-ink">
          Ringkasan Pelajaran
        </h2>

        <div>
          <label htmlFor="lesson-title" className={labelClass}>
            Judul materi
          </label>
          <input
            id="lesson-title"
            type="text"
            value={form.title}
            placeholder="Contoh: Literasi Keuangan Dasar UMKM"
            onChange={(e) => onFormChange((p) => ({ ...p, title: e.target.value }), { contentEdited: true })}
            onBlur={() => markTouched("title")}
            aria-invalid={titleErr ? true : undefined}
            aria-describedby={titleErr ? "lesson-title-err" : undefined}
            className={inputClass}
          />
          <FieldError id="lesson-title-err" message={titleErr} />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="lesson-badge" className={labelClass}>
              Nama lencana
            </label>
            <input
              id="lesson-badge"
              type="text"
              value={form.badgeName}
              placeholder="Contoh: Warung Rapi"
              onChange={(e) => onFormChange((p) => ({ ...p, badgeName: e.target.value }), { contentEdited: true })}
              onBlur={() => markTouched("badgeName")}
              aria-invalid={badgeErr ? true : undefined}
              aria-describedby={badgeErr ? "lesson-badge-err" : undefined}
              className={inputClass}
            />
            <FieldError id="lesson-badge-err" message={badgeErr} />
          </div>

          <div>
            <label htmlFor="lesson-duration" className={labelClass}>
              Durasi belajar
            </label>
            <input
              id="lesson-duration"
              type="text"
              value={form.duration}
              placeholder="Contoh: 5 Menit"
              onChange={(e) => onFormChange((p) => ({ ...p, duration: e.target.value }), { contentEdited: true })}
              onBlur={() => markTouched("duration")}
              aria-invalid={durationErr ? true : undefined}
              aria-describedby={durationErr ? "lesson-duration-err" : undefined}
              className={inputClass}
            />
            <FieldError id="lesson-duration-err" message={durationErr} />
          </div>

          <div>
            <label htmlFor="lesson-difficulty" className={labelClass}>
              Tingkat kesulitan
            </label>
            <select
              id="lesson-difficulty"
              value={form.difficulty}
              onChange={(e) =>
                onFormChange((p) => ({ ...p, difficulty: e.target.value as Module["difficulty"] }), {
                  contentEdited: true,
                })
              }
              onBlur={() => markTouched("difficulty")}
              aria-invalid={diffErr ? true : undefined}
              aria-describedby={diffErr ? "lesson-diff-err" : undefined}
              className={inputClass}
            >
              <option value="Pemula">Pemula</option>
              <option value="Menengah">Menengah</option>
              <option value="Lanjutan">Lanjutan</option>
            </select>
            <FieldError id="lesson-diff-err" message={diffErr} />
          </div>
        </div>

        <div>
          <label htmlFor="lesson-short-desc" className={labelClass}>
            Ringkasan singkat (tampil di daftar pelajaran)
          </label>
          <textarea
            id="lesson-short-desc"
            rows={2}
            value={form.shortDescription}
            placeholder="1–2 kalimat singkat tentang manfaat pelajaran ini..."
            onChange={(e) =>
              onFormChange((p) => ({ ...p, shortDescription: e.target.value }), { contentEdited: true })
            }
            onBlur={() => markTouched("shortDescription")}
            aria-invalid={shortDescErr ? true : undefined}
            aria-describedby={shortDescErr ? "lesson-short-desc-err" : undefined}
            className={textareaClass}
          />
          <FieldError id="lesson-short-desc-err" message={shortDescErr} />
        </div>

        <div>
          <label htmlFor="lesson-desc" className={labelClass}>
            Penjelasan lengkap materi
          </label>
          <textarea
            id="lesson-desc"
            rows={3}
            value={form.description}
            placeholder="Jelaskan apa yang akan dipelajari pemilik warung..."
            onChange={(e) => onFormChange((p) => ({ ...p, description: e.target.value }), { contentEdited: true })}
            onBlur={() => markTouched("description")}
            aria-invalid={descErr ? true : undefined}
            aria-describedby={descErr ? "lesson-desc-err" : undefined}
            className={textareaClass}
          />
          <FieldError id="lesson-desc-err" message={descErr} />
        </div>
      </section>

      {/* 3. Target capaian & learning path */}
      <section aria-labelledby="goals-section-title" className={cardClass}>
        <h2 id="goals-section-title" className="text-lg font-bold text-ink">
          Target Capaian &amp; Urutan Belajar
        </h2>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">Target capaian belajar</span>
            <button
              type="button"
              onClick={() => addStringListItem("targetCapaian")}
              className={smallButtonClass}
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
              Tambah target
            </button>
          </div>
          {form.targetCapaian.length === 0 ? (
            <p className="text-sm text-ink-muted">Belum ada target capaian.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {form.targetCapaian.map((item, idx) => (
                <li key={idx} className="flex items-center gap-2">
                  <label htmlFor={`target-capaian-${idx}`} className="sr-only">
                    Target capaian {idx + 1}
                  </label>
                  <input
                    id={`target-capaian-${idx}`}
                    type="text"
                    value={item}
                    placeholder={`Target belajar ${idx + 1}`}
                    onChange={(e) => updateStringList("targetCapaian", idx, e.target.value)}
                    onBlur={() => markTouched("targetCapaian")}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    aria-label={`Hapus target ${idx + 1}`}
                    onClick={() => removeStringListItem("targetCapaian", idx)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control border-[1.5px] border-line-strong text-expense hover:bg-expense-tint"
                  >
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <FieldError id="target-capaian-err" message={capaianErr} />
        </div>

        <div className="flex flex-col gap-2 border-t border-line pt-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-ink">Urutan materi</span>
            <button
              type="button"
              onClick={() => addStringListItem("learningPath")}
              className={smallButtonClass}
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
              Tambah langkah
            </button>
          </div>
          {form.learningPath.length === 0 ? (
            <p className="text-sm text-ink-muted">Belum ada langkah urutan materi.</p>
          ) : (
            <ol className="flex flex-col gap-2">
              {form.learningPath.map((step, idx) => (
                <li key={idx} className="flex items-center gap-2">
                  <span className="w-6 shrink-0 text-center text-sm font-bold text-ink-muted">{idx + 1}.</span>
                  <label htmlFor={`learning-path-${idx}`} className="sr-only">
                    Langkah urutan {idx + 1}
                  </label>
                  <input
                    id={`learning-path-${idx}`}
                    type="text"
                    value={step}
                    placeholder={`Langkah ${idx + 1}`}
                    onChange={(e) => updateStringList("learningPath", idx, e.target.value)}
                    onBlur={() => markTouched("learningPath")}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    aria-label={`Hapus langkah ${idx + 1}`}
                    onClick={() => removeStringListItem("learningPath", idx)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-control border-[1.5px] border-line-strong text-expense hover:bg-expense-tint"
                  >
                    <Trash2 aria-hidden="true" className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ol>
          )}
          <FieldError id="learning-path-err" message={pathErr} />
        </div>
      </section>

      {/* 4. Sub-materis */}
      <section aria-labelledby="submateris-section-title" className={cardClass}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="submateris-section-title" className="text-lg font-bold text-ink">
            Bagian Materi ({form.subMateris.length})
          </h2>
          <button type="button" onClick={addSubMateri} className={smallButtonClass}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Tambah bagian
          </button>
        </div>

        <FieldError id="submateris-section-err" message={showError("subMateris", errors.subMaterisSection)} />

        <div className="flex flex-col gap-4">
          {form.subMateris.map((sub, idx) => {
            const subErrs = errors.subMateris[idx] ?? {};
            const subTitleErr = showError(`sub-${idx}-title`, subErrs.title);
            const subIntroErr = showError(`sub-${idx}-shortIntro`, subErrs.shortIntro);
            const subBodyErr = showError(`sub-${idx}-body`, subErrs.body);
            return (
              <div key={idx} className="flex flex-col gap-3 rounded-control border-[1.5px] border-line bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-ink">Bagian {idx + 1}</h3>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSubMateri(idx, -1)}
                      aria-label={`Naikkan bagian ${idx + 1}`}
                      className={smallButtonClass}
                    >
                      <ArrowUp aria-hidden="true" className="h-4 w-4" />
                      Naik
                    </button>
                    <button
                      type="button"
                      disabled={idx === form.subMateris.length - 1}
                      onClick={() => moveSubMateri(idx, 1)}
                      aria-label={`Turunkan bagian ${idx + 1}`}
                      className={smallButtonClass}
                    >
                      <ArrowDown aria-hidden="true" className="h-4 w-4" />
                      Turun
                    </button>
                    <button
                      type="button"
                      disabled={form.subMateris.length <= 1}
                      onClick={() => removeSubMateri(idx)}
                      aria-label={`Hapus bagian ${idx + 1}`}
                      className="inline-flex h-11 items-center justify-center gap-1 rounded-control border-[1.5px] border-line-strong bg-surface-raised px-3 text-sm font-semibold text-expense hover:bg-expense-tint disabled:border-line disabled:bg-surface-sunk disabled:text-ink-muted"
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                      Hapus
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor={`sub-${idx}-title`} className={labelClass}>
                    Judul bagian {idx + 1}
                  </label>
                  <input
                    id={`sub-${idx}-title`}
                    type="text"
                    value={sub.title}
                    placeholder="Contoh: Dua dompet, tidak dicampur"
                    onChange={(e) => updateSubMateri(idx, { title: e.target.value })}
                    onBlur={() => markTouched(`sub-${idx}-title`)}
                    aria-invalid={subTitleErr ? true : undefined}
                    aria-describedby={subTitleErr ? `sub-${idx}-title-err` : undefined}
                    className={inputClass}
                  />
                  <FieldError id={`sub-${idx}-title-err`} message={subTitleErr} />
                </div>

                <div>
                  <label htmlFor={`sub-${idx}-intro`} className={labelClass}>
                    Pengantar singkat bagian {idx + 1}
                  </label>
                  <input
                    id={`sub-${idx}-intro`}
                    type="text"
                    value={sub.shortIntro}
                    placeholder="1 kalimat pembuka yang akrab untuk pemilik warung"
                    onChange={(e) => updateSubMateri(idx, { shortIntro: e.target.value })}
                    onBlur={() => markTouched(`sub-${idx}-shortIntro`)}
                    aria-invalid={subIntroErr ? true : undefined}
                    aria-describedby={subIntroErr ? `sub-${idx}-intro-err` : undefined}
                    className={inputClass}
                  />
                  <FieldError id={`sub-${idx}-intro-err`} message={subIntroErr} />
                </div>

                <div>
                  <label htmlFor={`sub-${idx}-body`} className={labelClass}>
                    Isi bagian {idx + 1}
                  </label>
                  <textarea
                    id={`sub-${idx}-body`}
                    rows={5}
                    value={sub.body}
                    placeholder="Tulis penjelasan dengan kalimat pendek. Baris baru tetap dipertahankan."
                    onChange={(e) => updateSubMateri(idx, { body: e.target.value })}
                    onBlur={() => markTouched(`sub-${idx}-body`)}
                    aria-invalid={subBodyErr ? true : undefined}
                    aria-describedby={subBodyErr ? `sub-${idx}-body-err` : undefined}
                    className={textareaClass}
                  />
                  <FieldError id={`sub-${idx}-body-err`} message={subBodyErr} />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. Optional YouTube */}
      <section aria-labelledby="youtube-section-title" className={cardClass}>
        <div>
          <h2 id="youtube-section-title" className="text-lg font-bold text-ink">
            Video YouTube (Opsional)
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Isi keduanya jika ada video pendukung, atau kosongkan semua jika tidak ada.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="lesson-yt-id" className={labelClass}>
              Kode video YouTube (11 karakter)
            </label>
            <input
              id="lesson-yt-id"
              type="text"
              value={form.youtubeId}
              placeholder="Contoh: 7yW_GD-RoZY"
              onChange={(e) => onFormChange((p) => ({ ...p, youtubeId: e.target.value }), { contentEdited: true })}
              onBlur={() => markTouched("youtubeId")}
              aria-invalid={ytIdErr || ytPairErr ? true : undefined}
              aria-describedby={ytIdErr ? "lesson-yt-id-err" : undefined}
              className={inputClass}
            />
            <FieldError id="lesson-yt-id-err" message={ytIdErr} />
          </div>
          <div>
            <label htmlFor="lesson-yt-title" className={labelClass}>
              Judul video YouTube
            </label>
            <input
              id="lesson-yt-title"
              type="text"
              value={form.youtubeTitle}
              placeholder="Contoh: Cara Mengatur Keuangan Warung"
              onChange={(e) =>
                onFormChange((p) => ({ ...p, youtubeTitle: e.target.value }), { contentEdited: true })
              }
              onBlur={() => markTouched("youtubeTitle")}
              aria-invalid={ytTitleErr || ytPairErr ? true : undefined}
              aria-describedby={ytTitleErr ? "lesson-yt-title-err" : undefined}
              className={inputClass}
            />
            <FieldError id="lesson-yt-title-err" message={ytTitleErr} />
          </div>
        </div>
        <FieldError id="lesson-yt-pair-err" message={ytPairErr} />
      </section>

      {/* 6. Practice quiz */}
      <section aria-labelledby="quiz-section-title" className={cardClass}>
        <h2 id="quiz-section-title" className="text-lg font-bold text-ink">
          Latihan Praktik (Kuis)
        </h2>

        <div>
          <label htmlFor="quiz-title-input" className={labelClass}>
            Judul latihan
          </label>
          <input
            id="quiz-title-input"
            type="text"
            value={form.practiceScenario.title}
            placeholder="Contoh: Praktik Kasus: Minyak Goreng Rumah Tangga"
            onChange={(e) =>
              onFormChange(
                (p) => ({ ...p, practiceScenario: { ...p.practiceScenario, title: e.target.value } }),
                { contentEdited: true },
              )
            }
            onBlur={() => markTouched("practiceTitle")}
            aria-invalid={psTitleErr ? true : undefined}
            aria-describedby={psTitleErr ? "quiz-title-err" : undefined}
            className={inputClass}
          />
          <FieldError id="quiz-title-err" message={psTitleErr} />
        </div>

        <div>
          <label htmlFor="quiz-instructions" className={labelClass}>
            Cerita atau petunjuk kasus
          </label>
          <textarea
            id="quiz-instructions"
            rows={3}
            value={form.practiceScenario.instructions}
            placeholder="Ceritakan contoh kasus di warung sehari-hari..."
            onChange={(e) =>
              onFormChange(
                (p) => ({ ...p, practiceScenario: { ...p.practiceScenario, instructions: e.target.value } }),
                { contentEdited: true },
              )
            }
            onBlur={() => markTouched("practiceInstructions")}
            aria-invalid={psInstErr ? true : undefined}
            aria-describedby={psInstErr ? "quiz-inst-err" : undefined}
            className={textareaClass}
          />
          <FieldError id="quiz-inst-err" message={psInstErr} />
        </div>

        <div>
          <label htmlFor="quiz-question" className={labelClass}>
            Pertanyaan latihan
          </label>
          <input
            id="quiz-question"
            type="text"
            value={form.practiceScenario.question}
            placeholder="Apa langkah yang paling tepat?"
            onChange={(e) =>
              onFormChange(
                (p) => ({ ...p, practiceScenario: { ...p.practiceScenario, question: e.target.value } }),
                { contentEdited: true },
              )
            }
            onBlur={() => markTouched("practiceQuestion")}
            aria-invalid={psQuestErr ? true : undefined}
            aria-describedby={psQuestErr ? "quiz-question-err" : undefined}
            className={inputClass}
          />
          <FieldError id="quiz-question-err" message={psQuestErr} />
        </div>

        <fieldset className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <legend className={labelClass}>Pilihan jawaban (2–6 pilihan; pilih satu jawaban benar)</legend>
            <button
              type="button"
              disabled={form.practiceScenario.options.length >= 6}
              onClick={addOption}
              className={smallButtonClass}
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
              Tambah pilihan
            </button>
          </div>
          {form.practiceScenario.options.map((opt, idx) => {
            const letter = String.fromCharCode(65 + idx);
            const isCorrect = form.practiceScenario.correctIndex === idx;
            return (
              <div
                key={idx}
                className={`flex flex-col gap-2 rounded-control border-[1.5px] p-3 sm:flex-row sm:items-center ${
                  isCorrect ? "border-income bg-income-tint/35" : "border-line bg-surface"
                }`}
              >
                <label className="flex min-h-11 shrink-0 items-center gap-2 text-sm font-semibold text-ink">
                  <input
                    type="radio"
                    name="correct-option-index"
                    checked={isCorrect}
                    aria-label={`Tandai pilihan ${letter} sebagai jawaban benar`}
                    onChange={() =>
                      onFormChange(
                        (p) => ({
                          ...p,
                          practiceScenario: { ...p.practiceScenario, correctIndex: idx },
                        }),
                        { contentEdited: true },
                      )
                    }
                    className="h-5 w-5 shrink-0 accent-[var(--color-income)]"
                  />
                  <span>{letter}. Benar</span>
                </label>

                <label htmlFor={`quiz-option-${idx}`} className="sr-only">
                  Teks pilihan {letter}
                </label>
                <input
                  id={`quiz-option-${idx}`}
                  type="text"
                  value={opt}
                  placeholder={`Isi pilihan ${letter}`}
                  onChange={(e) => updateOption(idx, e.target.value)}
                  onBlur={() => markTouched("practiceOptions")}
                  className={inputClass}
                />

                <button
                  type="button"
                  disabled={form.practiceScenario.options.length <= 2}
                  aria-label={`Hapus pilihan ${letter}`}
                  onClick={() => removeOption(idx)}
                  className="inline-flex h-11 shrink-0 items-center justify-center gap-1 rounded-control border-[1.5px] border-line-strong bg-surface-raised px-3 text-sm font-semibold text-expense hover:bg-expense-tint disabled:border-line disabled:bg-surface-sunk disabled:text-ink-muted"
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                  Hapus
                </button>
              </div>
            );
          })}
          <FieldError id="quiz-options-err" message={psOptErr} />
          <FieldError id="quiz-correct-err" message={psCorrectErr} />
        </fieldset>

        <div>
          <label htmlFor="quiz-explanation" className={labelClass}>
            Penjelasan jawaban benar
          </label>
          <textarea
            id="quiz-explanation"
            rows={2}
            value={form.practiceScenario.explanation}
            placeholder="Jelaskan singkat kenapa jawaban tersebut benar..."
            onChange={(e) =>
              onFormChange(
                (p) => ({ ...p, practiceScenario: { ...p.practiceScenario, explanation: e.target.value } }),
                { contentEdited: true },
              )
            }
            onBlur={() => markTouched("practiceExplanation")}
            aria-invalid={psExpErr ? true : undefined}
            aria-describedby={psExpErr ? "quiz-explanation-err" : undefined}
            className={textareaClass}
          />
          <FieldError id="quiz-explanation-err" message={psExpErr} />
        </div>
      </section>

      {/* 7. Version metadata (sources, checked_at, note) + Save draft */}
      <section aria-labelledby="version-meta-title" className={cardClass}>
        <h2 id="version-meta-title" className="text-lg font-bold text-ink">
          Sumber, Tanggal Cek &amp; Catatan Versi
        </h2>

        <div>
          <label htmlFor="lesson-sources" className={labelClass}>
            Sumber rujukan (satu URL per baris)
          </label>
          <textarea
            id="lesson-sources"
            rows={3}
            value={form.sourcesText}
            placeholder={"https://oss.go.id\nhttps://bpjph.halal.go.id"}
            onChange={(e) => onFormChange((p) => ({ ...p, sourcesText: e.target.value }))}
            aria-invalid={sourceFormatHint ? true : undefined}
            aria-describedby={sourceFormatHint ? "lesson-sources-err" : "lesson-sources-help"}
            className={textareaClass}
          />
          <p id="lesson-sources-help" className="mt-1 text-xs text-ink-muted">
            Boleh dikosongkan untuk draf, tetapi wajib diisi minimal 1 tautan http/https sebelum terbit.
          </p>
          <FieldError id="lesson-sources-err" message={sourceFormatHint} />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="lesson-checked-at" className={labelClass}>
              Tanggal cek fakta terakhir
            </label>
            <input
              id="lesson-checked-at"
              type="date"
              max={today}
              value={form.checkedAt}
              onChange={(e) => onFormChange((p) => ({ ...p, checkedAt: e.target.value }))}
              aria-invalid={futureDateHint ? true : undefined}
              aria-describedby={futureDateHint ? "lesson-checked-at-err" : undefined}
              className={inputClass}
            />
            <FieldError id="lesson-checked-at-err" message={futureDateHint} />
          </div>

          <div>
            <label htmlFor="lesson-note" className={labelClass}>
              Catatan perubahan versi (wajib)
            </label>
            <input
              id="lesson-note"
              type="text"
              value={form.note}
              placeholder="Contoh: Tambah contoh warung dan sumber NIB"
              onChange={(e) => onFormChange((p) => ({ ...p, note: e.target.value }))}
              onBlur={() => markTouched("note")}
              aria-invalid={noteErr ? true : undefined}
              aria-describedby={noteErr ? "lesson-note-err" : undefined}
              className={inputClass}
            />
            <FieldError id="lesson-note-err" message={noteErr} />
          </div>
        </div>

        {triedSave && errors.allMessages.length > 0 && (
          <div role="alert" className="rounded-control bg-expense-tint px-4 py-3 text-sm text-expense">
            <p className="font-bold">Periksa kembali bagian yang belum lengkap sebelum menyimpan draf:</p>
            <ul className="mt-1 list-disc pl-5">
              {errors.allMessages.slice(0, 5).map((msg, i) => (
                <li key={i}>{msg}</li>
              ))}
              {errors.allMessages.length > 5 && <li>...dan {errors.allMessages.length - 5} bagian lainnya.</li>}
            </ul>
          </div>
        )}

        {saveError && (
          <p role="alert" className="rounded-control bg-expense-tint px-4 py-3 text-base text-expense">
            {saveError}
          </p>
        )}
        {saveSuccess && (
          <p role="status" className="rounded-control bg-income-tint px-4 py-3 text-base text-income">
            {saveSuccess}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
          <p className="text-sm text-ink-muted">
            Menyimpan draf membuat versi baru tanpa mengubah versi yang sedang terbit.
          </p>
          <button
            type="submit"
            disabled={savingDraft}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-control bg-accent-catat px-6 text-base font-semibold text-on-accent hover:bg-accent-catat-deep disabled:opacity-60"
          >
            <Save aria-hidden="true" className="h-4 w-4" />
            {savingDraft ? "Menyimpan draf..." : "Simpan draf"}
          </button>
        </div>
      </section>
    </form>
  );
}
