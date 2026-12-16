"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Eye, FileEdit, RotateCcw, X } from "lucide-react";
import { formatIndoDate } from "@/lib/format";
import type { LessonRow, LessonVersionRow } from "@/lib/lessons/types";
import { publishChecklist } from "./lessonStatus";

export interface VersionHistoryProps {
  lesson: LessonRow;
  versions: LessonVersionRow[];
  authorNamesById: Record<string, string>;
  activePreviewVersionId: string | null;
  today: string;
  onPreviewVersion: (version: LessonVersionRow) => void;
  onLoadAsBase: (version: LessonVersionRow) => void;
  onRollbackPublish: (version: LessonVersionRow) => Promise<boolean>;
}

const dateTimeFormat = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function formatTimestamp(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  return dateTimeFormat.format(new Date(ms));
}

/**
 * Append-only version timeline (newest first) with preview, fork-to-editor, and checklist-gated rollback.
 */
export default function VersionHistory({
  lesson,
  versions,
  authorNamesById,
  activePreviewVersionId,
  today,
  onPreviewVersion,
  onLoadAsBase,
  onRollbackPublish,
}: VersionHistoryProps) {
  const [rollbackTarget, setRollbackTarget] = useState<LessonVersionRow | null>(null);
  const [rollbackLangChecked, setRollbackLangChecked] = useState(false);
  const [rollingBack, setRollingBack] = useState(false);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!rollbackTarget) return;
    cancelRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !rollingBack) {
        setRollbackTarget(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [rollbackTarget, rollingBack]);

  const sortedVersions = [...versions].sort((a, b) => {
    const diff = Date.parse(b.created_at) - Date.parse(a.created_at);
    return Number.isFinite(diff) ? diff : 0;
  });

  const openRollbackDialog = (v: LessonVersionRow) => {
    setRollbackLangChecked(false);
    setRollbackTarget(v);
  };

  const confirmRollback = async () => {
    if (!rollbackTarget) return;
    setRollingBack(true);
    try {
      const ok = await onRollbackPublish(rollbackTarget);
      if (ok) {
        setRollbackTarget(null);
      }
    } finally {
      setRollingBack(false);
    }
  };

  const rollbackChecklist = rollbackTarget
    ? publishChecklist({
        content: rollbackTarget.content,
        sources: rollbackTarget.sources,
        checkedAt: rollbackTarget.checked_at,
        languageConfirmed: rollbackLangChecked,
        today,
      })
    : null;

  return (
    <section aria-labelledby="history-heading" className="flex flex-col gap-4 rounded-sheet bg-surface-raised p-5 sm:p-6">
      <div>
        <h2 id="history-heading" className="text-lg font-bold text-ink">
          Riwayat Versi
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          Setiap simpan draf membuat catatan baru. Versi lama tidak pernah diubah atau dihapus.
        </p>
      </div>

      {sortedVersions.length === 0 ? (
        <p className="text-base text-ink-muted">Belum ada versi tersimpan.</p>
      ) : (
        <ol aria-label="Daftar versi materi" className="flex flex-col gap-3">
          {sortedVersions.map((v, idx) => {
            const versionNumber = sortedVersions.length - idx;
            const isPublished = lesson.status === "published" && lesson.published_version_id === v.id;
            const isLastPublishedArchived = lesson.status === "archived" && lesson.published_version_id === v.id;
            const isPreviewing = activePreviewVersionId === v.id;
            const authorName = v.author_id ? authorNamesById[v.author_id] || "Admin" : "Bawaan sistem";
            const dataCheck = publishChecklist({
              content: v.content,
              sources: v.sources,
              checkedAt: v.checked_at,
              languageConfirmed: true,
              today,
            });

            return (
              <li
                key={v.id}
                className={`flex flex-col gap-3 rounded-control border-[1.5px] p-4 ${
                  isPublished
                    ? "border-income bg-income-tint/40"
                    : isPreviewing
                      ? "border-accent-catat bg-accent-catat-tint/40"
                      : "border-line bg-surface"
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-base font-bold text-ink">Versi {versionNumber}</span>
                      {isPublished && (
                        <span className="rounded-full bg-income-tint px-2.5 py-0.5 text-xs font-semibold text-income">
                          Sedang terbit
                        </span>
                      )}
                      {isLastPublishedArchived && (
                        <span className="rounded-full bg-surface-sunk px-2.5 py-0.5 text-xs font-semibold text-ink-muted">
                          Terakhir terbit (diarsipkan)
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-ink-muted">
                      {formatTimestamp(v.created_at)} · Oleh {authorName}
                    </p>
                  </div>
                </div>

                <p className="text-base text-ink">{v.note || "Tanpa catatan perubahan"}</p>

                <p className="text-sm text-ink-muted">
                  Dicek: {v.checked_at ? formatIndoDate(v.checked_at) : "Belum dicek"} ·{" "}
                  {v.sources.length > 0 ? `${v.sources.length} sumber rujukan` : "Belum ada sumber"}
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onPreviewVersion(v)}
                    className="inline-flex h-11 items-center gap-1.5 rounded-control border-[1.5px] border-line-strong bg-surface-raised px-3 text-sm font-semibold text-ink hover:border-accent-catat hover:bg-accent-catat-tint hover:text-accent-catat"
                  >
                    <Eye aria-hidden="true" className="h-4 w-4" />
                    Lihat
                  </button>
                  <button
                    type="button"
                    onClick={() => onLoadAsBase(v)}
                    className="inline-flex h-11 items-center gap-1.5 rounded-control border-[1.5px] border-line-strong bg-surface-raised px-3 text-sm font-semibold text-ink hover:border-accent-catat hover:bg-accent-catat-tint hover:text-accent-catat"
                  >
                    <FileEdit aria-hidden="true" className="h-4 w-4" />
                    Pakai sebagai dasar
                  </button>
                  {!isPublished && (
                    <button
                      type="button"
                      disabled={!dataCheck.canPublish}
                      onClick={() => openRollbackDialog(v)}
                      className="inline-flex h-11 items-center gap-1.5 rounded-control border-[1.5px] border-accent-catat bg-surface-raised px-3 text-sm font-semibold text-accent-catat hover:bg-accent-catat-tint disabled:border-line disabled:bg-surface-sunk disabled:text-ink-muted"
                    >
                      <RotateCcw aria-hidden="true" className="h-4 w-4" />
                      Terbitkan lagi
                    </button>
                  )}
                </div>

                {!isPublished && !dataCheck.canPublish && (
                  <p className="text-xs text-ink-muted">
                    Belum bisa diterbitkan ulang karena isi, sumber URL, atau tanggal cek belum memenuhi syarat.
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}

      {rollbackTarget && rollbackChecklist && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
          onClick={() => {
            if (!rollingBack) setRollbackTarget(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="rollback-dialog-title"
            onClick={(e) => e.stopPropagation()}
            className="flex w-full max-w-lg flex-col gap-4 rounded-sheet bg-surface-raised p-6 text-ink shadow-[0_12px_32px_-12px_rgb(26_34_48/0.35)]"
          >
            <h3 id="rollback-dialog-title" className="text-xl font-bold">
              Terbitkan ulang versi ini?
            </h3>
            <p className="text-base text-ink-muted">
              Pemilik warung akan melihat isi versi tanggal {formatTimestamp(rollbackTarget.created_at)}
              {rollbackTarget.note ? ` (“${rollbackTarget.note}”)` : ""}.
            </p>

            <ul className="flex flex-col gap-2">
              {rollbackChecklist.items.map((item) => {
                if (item.key === "language") {
                  return (
                    <li key={item.key}>
                      <label className="flex min-h-11 items-start gap-3 rounded-control border-[1.5px] border-line-strong bg-surface p-3 text-base text-ink">
                        <input
                          type="checkbox"
                          checked={rollbackLangChecked}
                          onChange={(e) => setRollbackLangChecked(e.target.checked)}
                          className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-accent-catat)]"
                        />
                        <span className="flex-1 font-medium">{item.label}</span>
                      </label>
                    </li>
                  );
                }
                return (
                  <li
                    key={item.key}
                    className={`flex items-start gap-2 rounded-control px-3 py-2 text-sm ${
                      item.ok ? "bg-income-tint text-income" : "bg-expense-tint text-expense"
                    }`}
                  >
                    {item.ok ? (
                      <Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                    ) : (
                      <X aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                    )}
                    <span className="text-ink">{item.label}</span>
                  </li>
                );
              })}
            </ul>

            <div className="flex justify-end gap-3 pt-2">
              <button
                ref={cancelRef}
                type="button"
                disabled={rollingBack}
                onClick={() => setRollbackTarget(null)}
                className="h-12 rounded-control border-[1.5px] border-line-strong px-4 text-base font-semibold text-ink hover:bg-surface-sunk"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!rollbackChecklist.canPublish || rollingBack}
                onClick={() => void confirmRollback()}
                className="h-12 rounded-control bg-accent-catat px-5 text-base font-semibold text-on-accent hover:bg-accent-catat-deep disabled:bg-surface-sunk disabled:text-ink-muted"
              >
                {rollingBack ? "Menerbitkan..." : "Terbitkan versi ini"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
