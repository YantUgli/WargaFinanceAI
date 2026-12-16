"use client";

import React, { useMemo, useState } from "react";
import { BookOpen, Send } from "lucide-react";
import { useLessons } from "@/lib/lessons/useLessons";
import { MAX_NOTE_LENGTH, type ReportNoteRow } from "@/lib/reports/types";
import { addNote, formatNoteTime } from "./pendampingApi";

interface NotesPanelProps {
  reportId: string;
  initialNotes: ReportNoteRow[];
}

/**
 * Displays existing pendamping notes (oldest first) and provides a form to
 * send a new note with an optional published Belajar lesson suggestion.
 */
export default function NotesPanel({ reportId, initialNotes }: NotesPanelProps) {
  const { modules } = useLessons();
  const [notes, setNotes] = useState<ReportNoteRow[]>(initialNotes);
  const [body, setBody] = useState("");
  const [lessonId, setLessonId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState(false);

  const lessonTitlesById = useMemo(() => {
    const map = new Map<string, string>();
    for (const mod of modules) {
      map.set(mod.id, mod.title);
    }
    return map;
  }, [modules]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmed = body.trim();
    if (!trimmed) {
      setError("Tulis catatan terlebih dahulu sebelum mengirim.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSentNotice(false);

    const res = await addNote(reportId, trimmed, lessonId || null);
    setSubmitting(false);

    if (res.error !== undefined) {
      setError(res.error);
      return;
    }

    setNotes((prev) => [...prev, res.data]);
    setBody("");
    setLessonId("");
    setSentNotice(true);
  };

  return (
    <section
      aria-labelledby="notes-panel-title"
      className="flex flex-col gap-5 rounded-sheet bg-surface-raised p-5 sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id="notes-panel-title" className="text-xl font-bold text-ink">
          Catatan Pendamping
        </h2>
        <p className="text-sm text-ink-muted">
          Catatan yang Anda kirim bisa dibaca oleh pemilik warung pada laporan ini.
        </p>
      </div>

      {notes.length === 0 ? (
        <p className="rounded-control bg-surface px-4 py-3 text-base text-ink-muted">
          Belum ada catatan untuk laporan ini.
        </p>
      ) : (
        <ul aria-label="Daftar catatan pendamping" className="flex flex-col gap-3">
          {notes.map((note) => {
            const suggestedTitle = note.lesson_id
              ? lessonTitlesById.get(note.lesson_id) ?? note.lesson_id
              : null;
            return (
              <li
                key={note.id}
                className="flex flex-col gap-2 rounded-control bg-surface p-4"
              >
                <p className="whitespace-pre-wrap break-words text-base text-ink">{note.body}</p>
                {suggestedTitle && (
                  <p className="inline-flex w-fit items-center gap-1.5 rounded-full bg-accent-belajar-tint px-3 py-1 text-sm font-semibold text-accent-belajar">
                    <BookOpen aria-hidden="true" className="h-4 w-4 shrink-0" />
                    <span>Materi disarankan: {suggestedTitle}</span>
                  </p>
                )}
                <p className="text-xs text-ink-muted">{formatNoteTime(note.created_at)}</p>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4 border-t border-line pt-5">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <label htmlFor="pendamping-note-body" className="text-sm font-semibold text-ink">
              Tulis catatan untuk pemilik
            </label>
            <span className="text-xs font-semibold text-ink-muted">
              {body.length}/{MAX_NOTE_LENGTH}
            </span>
          </div>
          <textarea
            id="pendamping-note-body"
            rows={3}
            maxLength={MAX_NOTE_LENGTH}
            placeholder="Contoh: Penjualan minggu ini bagus, coba pisahkan uang belanja harian dan uang pribadi..."
            value={body}
            onChange={(e) => {
              setBody(e.target.value);
              if (error) setError(null);
              if (sentNotice) setSentNotice(false);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "pendamping-note-error" : undefined}
            className="w-full rounded-control border-[1.5px] border-line-strong bg-surface-raised p-3 text-base text-ink outline-none focus:border-accent-catat"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="pendamping-note-lesson" className="text-sm font-semibold text-ink">
            Sarankan materi (opsional)
          </label>
          <select
            id="pendamping-note-lesson"
            value={lessonId}
            onChange={(e) => setLessonId(e.target.value)}
            className="h-12 w-full rounded-control border-[1.5px] border-line-strong bg-surface-raised px-3 text-base text-ink outline-none focus:border-accent-catat"
          >
            <option value="">Tidak ada saran materi</option>
            {modules.map((mod) => (
              <option key={mod.id} value={mod.id}>
                {mod.title}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <p id="pendamping-note-error" role="alert" className="text-sm font-semibold text-expense">
            {error}
          </p>
        )}

        {sentNotice && (
          <p role="status" className="text-sm font-semibold text-income">
            Catatan terkirim.
          </p>
        )}

        <div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-control bg-accent-catat px-5 text-base font-semibold text-on-accent hover:bg-accent-catat-deep disabled:opacity-60"
          >
            <Send aria-hidden="true" className="h-4 w-4" />
            {submitting ? "Mengirim..." : "Kirim catatan"}
          </button>
        </div>
      </form>
    </section>
  );
}
