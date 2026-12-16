"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { formatIndoDate } from "@/lib/format";
import { useLessons } from "@/lib/lessons/useLessons";
import { localISODate } from "@/lib/period";
import { sharedReportStatus, type ReportNoteRow } from "@/lib/reports/types";
import { revokeReport, type OwnerSharedReportSummary } from "./ownerReportsApi";

interface SharedReportsListProps {
  reports: readonly OwnerSharedReportSummary[];
  notesByReportId: Readonly<Record<string, readonly ReportNoteRow[]>>;
  loading: boolean;
  loadError: string;
  isOnline: boolean;
  onRetry: () => void;
  onRevoked: (updated: OwnerSharedReportSummary) => void;
}

export default function SharedReportsList({
  reports,
  notesByReportId,
  loading,
  loadError,
  isOnline,
  onRetry,
  onRevoked,
}: SharedReportsListProps) {
  const { modules } = useLessons();
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revokeErrorById, setRevokeErrorById] = useState<Record<string, string>>({});
  const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>({});

  const lessonTitleById = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of modules) {
      map.set(m.id, m.title);
    }
    return map;
  }, [modules]);

  const handleConfirmRevoke = async (id: string) => {
    setRevokingId(id);
    setRevokeErrorById((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });

    const res = await revokeReport(id);
    setRevokingId(null);

    if (res.error !== undefined) {
      setRevokeErrorById((prev) => ({ ...prev, [id]: res.error }));
      return;
    }

    setConfirmRevokeId(null);
    onRevoked(res.data);
  };

  const toggleNotes = (id: string) => {
    setExpandedNotes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-lg font-bold text-ink">Laporan yang Anda bagikan</h3>

      {loading && reports.length === 0 ? (
        <p className="rounded-sheet bg-surface-raised p-4 text-base text-ink-muted">
          Memuat daftar laporan...
        </p>
      ) : loadError && reports.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-sheet bg-surface-raised p-4">
          <p className="text-base text-expense">{loadError}</p>
          {isOnline && (
            <button
              type="button"
              onClick={onRetry}
              className="h-11 rounded-control bg-accent-bukukas px-4 text-sm font-semibold text-on-accent hover:bg-accent-bukukas-deep"
            >
              Coba lagi
            </button>
          )}
        </div>
      ) : reports.length === 0 ? (
        <p className="rounded-sheet bg-surface-raised p-4 text-base text-ink-muted">
          Belum ada laporan yang dibagikan.
        </p>
      ) : (
        <ul aria-label="Laporan yang Anda bagikan" className="flex flex-col gap-3">
          {reports.map((report) => {
            const status = sharedReportStatus(report);
            const notes = notesByReportId[report.id] ?? [];
            const isExpanded = Boolean(expandedNotes[report.id]);
            const revokeError = revokeErrorById[report.id];

            const statusLabel =
              status === "active"
                ? `Aktif sampai ${formatIndoDate(localISODate(new Date(report.expires_at)))}`
                : status === "revoked"
                  ? "Sudah dicabut"
                  : "Sudah lewat masa berlaku";

            const statusClass =
              status === "active"
                ? "bg-income-tint text-income"
                : status === "revoked"
                  ? "bg-expense-tint text-expense"
                  : "bg-surface-sunk text-ink-muted";

            const rangeLabel =
              report.range_start === report.range_end
                ? formatIndoDate(report.range_start)
                : `${formatIndoDate(report.range_start)} – ${formatIndoDate(report.range_end)}`;

            return (
              <li key={report.id} className="flex flex-col gap-3 rounded-sheet bg-surface-raised p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="break-all text-base font-bold text-ink">{report.pendamping_email}</p>
                    <p className="mt-0.5 text-sm text-ink-muted">{rangeLabel}</p>
                  </div>
                  <span className={`inline-flex w-fit shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${statusClass}`}>
                    {statusLabel}
                  </span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2">
                  {notes.length > 0 ? (
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={`report-notes-${report.id}`}
                      onClick={() => toggleNotes(report.id)}
                      className="inline-flex h-11 items-center gap-1.5 rounded-control px-3 text-sm font-semibold text-accent-bukukas hover:bg-accent-bukukas-tint"
                    >
                      {notes.length} catatan
                      {isExpanded ? (
                        <ChevronUp aria-hidden="true" className="h-4 w-4" />
                      ) : (
                        <ChevronDown aria-hidden="true" className="h-4 w-4" />
                      )}
                    </button>
                  ) : (
                    <span className="px-1 text-sm text-ink-muted">0 catatan</span>
                  )}

                  {status === "active" &&
                    (confirmRevokeId === report.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={revokingId === report.id || !isOnline}
                          onClick={() => handleConfirmRevoke(report.id)}
                          className="h-11 rounded-control bg-expense px-3 text-sm font-bold text-on-accent hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {revokingId === report.id ? "Mencabut..." : "Ya, cabut"}
                        </button>
                        <button
                          type="button"
                          disabled={revokingId === report.id}
                          onClick={() => setConfirmRevokeId(null)}
                          className="h-11 rounded-control px-3 text-sm font-semibold text-ink hover:bg-surface-sunk"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!isOnline}
                        onClick={() => setConfirmRevokeId(report.id)}
                        className="h-11 rounded-control px-3 text-sm font-semibold text-expense hover:bg-expense-tint disabled:cursor-not-allowed disabled:text-ink-muted disabled:hover:bg-transparent"
                      >
                        Cabut
                      </button>
                    ))}
                </div>

                {revokeError && (
                  <p role="alert" className="text-sm font-semibold text-expense">
                    {revokeError}
                  </p>
                )}

                {isExpanded && notes.length > 0 && (
                  <ul
                    id={`report-notes-${report.id}`}
                    className="flex flex-col gap-2 border-t border-line pt-3"
                  >
                    {notes.map((note) => {
                      const noteDate = formatIndoDate(localISODate(new Date(note.created_at)));
                      const lessonTitle = note.lesson_id
                        ? lessonTitleById.get(note.lesson_id) ?? note.lesson_id
                        : null;
                      return (
                        <li key={note.id} className="rounded-control bg-surface p-3">
                          <p className="whitespace-pre-line text-base text-ink">{note.body}</p>
                          <p className="mt-1 text-sm text-ink-muted">{noteDate}</p>
                          {lessonTitle && (
                            <p className="mt-1 text-sm font-semibold text-accent-bukukas">
                              Saran materi: {lessonTitle}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
