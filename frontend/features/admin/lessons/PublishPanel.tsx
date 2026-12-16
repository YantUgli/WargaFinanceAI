"use client";

import React, { useEffect, useRef, useState } from "react";
import { Archive, Check, Send, X } from "lucide-react";
import type { LessonRow, LessonVersionRow } from "@/lib/lessons/types";
import type { PublishChecklistResult } from "./lessonStatus";

export interface PublishPanelProps {
  lesson: LessonRow | null;
  activeVersion: LessonVersionRow | null;
  hasUnsavedVersionEdits: boolean;
  hasUnsavedMetaEdits: boolean;
  checklist: PublishChecklistResult;
  languageConfirmed: boolean;
  onLanguageConfirmedChange: (checked: boolean) => void;
  publishing: boolean;
  archiving: boolean;
  publishError: string;
  publishSuccess: string;
  onPublish: () => Promise<void>;
  onArchive: () => Promise<void>;
}

/**
 * Publish checklist, publish action, and archive confirmation dialog.
 */
export default function PublishPanel({
  lesson,
  activeVersion,
  hasUnsavedVersionEdits,
  hasUnsavedMetaEdits,
  checklist,
  languageConfirmed,
  onLanguageConfirmedChange,
  publishing,
  archiving,
  publishError,
  publishSuccess,
  onPublish,
  onArchive,
}: PublishPanelProps) {
  const [archiveConfirmOpen, setArchiveConfirmOpen] = useState(false);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const archiveTriggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!archiveConfirmOpen) return;
    cancelBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !archiving) {
        setArchiveConfirmOpen(false);
        archiveTriggerRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [archiveConfirmOpen, archiving]);

  const isAlreadyPublishedVersion =
    Boolean(lesson && activeVersion) &&
    lesson!.status === "published" &&
    lesson!.published_version_id === activeVersion!.id;

  const hasUnsaved = hasUnsavedVersionEdits || hasUnsavedMetaEdits;
  const canClickPublish =
    Boolean(lesson && activeVersion) &&
    !hasUnsaved &&
    checklist.canPublish &&
    !isAlreadyPublishedVersion &&
    !publishing;

  const handleConfirmArchive = async () => {
    await onArchive();
    setArchiveConfirmOpen(false);
  };

  return (
    <section
      id="publish-panel"
      aria-labelledby="publish-heading"
      className="flex flex-col gap-4 rounded-sheet bg-surface-raised p-5 sm:p-6"
    >
      <div>
        <h2 id="publish-heading" className="text-lg font-bold text-ink">
          Syarat Terbit Materi
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Semua syarat di bawah harus terpenuhi sebelum materi tampil untuk pemilik warung.
        </p>
      </div>

      <ul className="flex flex-col gap-2.5" aria-label="Daftar periksa terbit">
        {checklist.items.map((item) => {
          if (item.key === "language") {
            return (
              <li key={item.key}>
                <label className="flex min-h-11 items-start gap-3 rounded-control border-[1.5px] border-line-strong bg-surface p-3 text-base text-ink has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink">
                  <input
                    type="checkbox"
                    checked={languageConfirmed}
                    onChange={(e) => onLanguageConfirmedChange(e.target.checked)}
                    className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-accent-catat)]"
                  />
                  <span className="flex flex-1 items-start justify-between gap-2">
                    <span className="font-medium">{item.label}</span>
                    {item.ok ? (
                      <Check aria-label="Memenuhi" className="mt-0.5 h-5 w-5 shrink-0 text-income" />
                    ) : (
                      <X aria-label="Belum memenuhi" className="mt-0.5 h-5 w-5 shrink-0 text-expense" />
                    )}
                  </span>
                </label>
              </li>
            );
          }

          return (
            <li
              key={item.key}
              className={`flex items-start gap-2.5 rounded-control px-3 py-2 text-base ${
                item.ok ? "bg-income-tint text-income" : "bg-expense-tint text-expense"
              }`}
            >
              {item.ok ? (
                <Check aria-label="Memenuhi" className="mt-0.5 h-5 w-5 shrink-0" />
              ) : (
                <X aria-label="Belum memenuhi" className="mt-0.5 h-5 w-5 shrink-0" />
              )}
              <span className="font-medium text-ink">{item.label}</span>
            </li>
          );
        })}
      </ul>

      {!lesson ? (
        <p className="rounded-control bg-surface-sunk px-3.5 py-2.5 text-sm text-ink-muted">
          Simpan draf terlebih dahulu sebelum menerbitkan materi.
        </p>
      ) : hasUnsaved ? (
        <p className="rounded-control bg-accent-belajar-tint px-3.5 py-2.5 text-sm font-semibold text-accent-belajar-deep">
          Ada perubahan yang belum disimpan. Simpan perubahan terlebih dahulu sebelum menerbitkan.
        </p>
      ) : isAlreadyPublishedVersion ? (
        <p className="rounded-control bg-income-tint px-3.5 py-2.5 text-sm font-semibold text-income">
          Versi ini sedang terbit dan dilihat pemilik warung.
        </p>
      ) : null}

      {publishError && (
        <p role="alert" className="rounded-control bg-expense-tint px-4 py-3 text-base text-expense">
          {publishError}
        </p>
      )}
      {publishSuccess && (
        <p role="status" className="rounded-control bg-income-tint px-4 py-3 text-base text-income">
          {publishSuccess}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <button
          type="button"
          disabled={!canClickPublish}
          onClick={() => void onPublish()}
          className="inline-flex h-12 items-center justify-center gap-2 rounded-control bg-accent-catat px-5 text-base font-semibold text-on-accent hover:bg-accent-catat-deep disabled:bg-surface-sunk disabled:text-ink-muted"
        >
          <Send aria-hidden="true" className="h-4 w-4" />
          {publishing ? "Menerbitkan..." : "Terbitkan versi ini"}
        </button>

        {lesson && lesson.status !== "archived" && (
          <button
            ref={archiveTriggerRef}
            type="button"
            disabled={archiving}
            onClick={() => setArchiveConfirmOpen(true)}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-control border-[1.5px] border-line-strong px-4 text-base font-semibold text-expense hover:bg-expense-tint disabled:opacity-60"
          >
            <Archive aria-hidden="true" className="h-4 w-4" />
            Arsipkan
          </button>
        )}
      </div>

      {archiveConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
          onClick={() => {
            if (!archiving) {
              setArchiveConfirmOpen(false);
              archiveTriggerRef.current?.focus();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="archive-dialog-title"
            aria-describedby="archive-dialog-desc"
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-md flex-col gap-4 rounded-sheet bg-surface-raised p-6 text-ink shadow-[0_12px_32px_-12px_rgb(26_34_48/0.35)]"
          >
            <h3 id="archive-dialog-title" className="text-xl font-bold">
              Arsipkan materi ini?
            </h3>
            <p id="archive-dialog-desc" className="text-base text-ink-muted">
              Pemilik warung akan berhenti melihat materi ini di tab Belajar dan halaman utama. Riwayat versi tetap
              tersimpan dan bisa diterbitkan lagi nanti.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                ref={cancelBtnRef}
                type="button"
                disabled={archiving}
                onClick={() => {
                  setArchiveConfirmOpen(false);
                  archiveTriggerRef.current?.focus();
                }}
                className="h-12 rounded-control border-[1.5px] border-line-strong px-4 text-base font-semibold text-ink hover:bg-surface-sunk"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={archiving}
                onClick={() => void handleConfirmArchive()}
                className="h-12 rounded-control bg-expense px-5 text-base font-semibold text-on-accent hover:brightness-110 disabled:opacity-60"
              >
                {archiving ? "Mengarsipkan..." : "Ya, arsipkan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
