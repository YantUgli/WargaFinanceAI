"use client";

import React from "react";
import { Eye, RotateCcw } from "lucide-react";
import ModuleDetail from "@/features/education/ModuleDetail";
import type { Module } from "@/features/education/types";

export interface LessonPreviewProps {
  module: Module;
  segments: string[];
  previewVersionLabel?: string | null;
  onExitVersionPreview?: () => void;
}

/**
 * Live owner-perspective preview of the current editor state (or a selected historical version).
 * Never writes quiz progress.
 */
export default function LessonPreview({
  module,
  segments,
  previewVersionLabel,
  onExitVersionPreview,
}: LessonPreviewProps) {
  return (
    <section aria-labelledby="preview-heading" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 id="preview-heading" className="text-lg font-bold text-ink">
            Pratinjau Tampilan Pemilik
          </h2>
          <p className="text-sm text-ink-muted">
            {segments.length > 0 ? `Disarankan untuk: ${segments.join(", ")}` : "Tampil untuk semua jenis usaha"}
          </p>
        </div>
      </div>

      {previewVersionLabel && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-sheet bg-accent-catat-tint px-4 py-3 text-sm text-accent-catat-deep"
        >
          <span className="inline-flex items-center gap-2 font-semibold">
            <Eye aria-hidden="true" className="h-4 w-4 shrink-0" />
            Sedang melihat {previewVersionLabel}
          </span>
          {onExitVersionPreview && (
            <button
              type="button"
              onClick={onExitVersionPreview}
              className="inline-flex h-11 items-center gap-1.5 rounded-control border border-accent-catat bg-surface-raised px-3 text-sm font-semibold text-accent-catat hover:bg-accent-catat-tint"
            >
              <RotateCcw aria-hidden="true" className="h-4 w-4" />
              Kembali ke pratinjau editor
            </button>
          )}
        </div>
      )}

      <div
        data-tab="belajar"
        className="rounded-sheet bg-surface-raised p-5 text-ink sm:p-6"
      >
        <ModuleDetail key={previewVersionLabel ?? "editor"} module={module} />
      </div>
    </section>
  );
}
