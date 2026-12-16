"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, RefreshCw } from "lucide-react";
import { formatIndoDate } from "@/lib/format";
import { localISODate } from "@/lib/period";
import LessonBadges from "./LessonBadges";
import { listAdminLessons, type AdminLessonSummary } from "./lessonsApi";
import { lessonBadges, versionTitle } from "./lessonStatus";

/**
 * Admin catalog of all lessons (draft, published, archived) ordered by `sort_order`.
 */
export default function LessonList() {
  const [items, setItems] = useState<AdminLessonSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLessons = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await listAdminLessons();
    if (res.error !== undefined) {
      setError(res.error);
      setItems([]);
    } else {
      setItems(res.data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void fetchLessons();
  }, [fetchLessons]);

  const today = localISODate();

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold leading-tight text-ink">Materi Belajar</h1>
          <p className="mt-1 text-base text-ink-muted">
            Kelola isi pelajaran, sumber rujukan, dan terbitkan ke pemilik warung.
          </p>
        </div>
        <Link
          href="/admin/materi/new"
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-control bg-accent-catat px-5 text-base font-semibold text-on-accent hover:bg-accent-catat-deep"
        >
          <Plus aria-hidden="true" className="h-5 w-5" />
          Materi baru
        </Link>
      </div>

      {loading ? (
        <div role="status" className="rounded-sheet bg-surface-raised p-6 text-base text-ink-muted">
          Memuat daftar materi...
        </div>
      ) : error ? (
        <div role="alert" className="flex flex-col gap-4 rounded-sheet bg-expense-tint p-6 text-expense">
          <p className="text-base font-semibold">{error}</p>
          <div>
            <button
              type="button"
              onClick={() => void fetchLessons()}
              className="inline-flex h-11 items-center gap-2 rounded-control border-[1.5px] border-expense bg-surface-raised px-4 text-base font-semibold text-expense hover:bg-expense-tint"
            >
              <RefreshCw aria-hidden="true" className="h-4 w-4" />
              Coba lagi
            </button>
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-start gap-4 rounded-sheet bg-surface-raised p-6">
          <p className="text-base text-ink-muted">Belum ada materi belajar.</p>
          <Link
            href="/admin/materi/new"
            className="inline-flex h-12 items-center justify-center gap-2 rounded-control bg-accent-catat px-5 text-base font-semibold text-on-accent hover:bg-accent-catat-deep"
          >
            <Plus aria-hidden="true" className="h-5 w-5" />
            Buat materi pertama
          </Link>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map(({ lesson, versions, latestVersion, publishedVersion }) => {
            const title = versionTitle(latestVersion, lesson.id);
            const badges = lessonBadges(lesson, versions, today);
            const checkedAt = (publishedVersion ?? latestVersion)?.checked_at ?? null;
            return (
              <li
                key={lesson.id}
                className="relative flex flex-col gap-3 rounded-sheet bg-surface-raised p-5 transition-colors hover:bg-accent-catat-tint"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 flex-col gap-1">
                    <h2 className="text-lg font-bold leading-snug text-ink">
                      <Link
                        href={`/admin/materi/${encodeURIComponent(lesson.id)}`}
                        className="after:absolute after:inset-0 after:rounded-sheet after:content-[''] focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-ink"
                      >
                        {title}
                      </Link>
                    </h2>
                    <p className="text-sm text-ink-muted">
                      Urutan {lesson.sort_order} · {lesson.id}
                      {lesson.segments.length > 0 ? ` · ${lesson.segments.length} jenis usaha` : " · Semua usaha"}
                    </p>
                  </div>
                  <LessonBadges badges={badges} />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-sm">
                  <span className="text-ink-muted">
                    Terakhir dicek: {checkedAt ? formatIndoDate(checkedAt) : "Belum dicek"}
                  </span>
                  <span aria-hidden="true" className="inline-flex items-center gap-1 font-semibold text-accent-catat">
                    Buka editor
                    <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
