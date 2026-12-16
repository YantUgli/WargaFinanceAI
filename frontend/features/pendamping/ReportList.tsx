"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Clock, Store } from "lucide-react";
import {
  formatDateRange,
  formatExpiryDate,
  listSharedWithMe,
  type SharedReportSummary,
} from "./pendampingApi";

interface ReportListProps {
  email: string;
}

/**
 * Lists active reports shared with the signed-in pendamping, or explains how
 * a warung owner can share their Buku Kas when none exist yet.
 */
export default function ReportList({ email }: ReportListProps) {
  const [reports, setReports] = useState<SharedReportSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await listSharedWithMe();
    if (res.error !== undefined) {
      setError(res.error);
    } else {
      setReports(res.data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <section className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold leading-tight text-ink">Laporan untuk Pendamping</h1>
        <p className="text-base text-ink-muted">
          Baca laporan usaha yang dibagikan pemilik warung dan tinggalkan catatan pendampingan.
        </p>
      </section>

      {loading ? (
        <div role="status" className="rounded-sheet bg-surface-raised p-6 text-base text-ink-muted">
          Memuat daftar laporan...
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-4 rounded-sheet bg-expense-tint p-6 text-expense"
        >
          <p className="text-base font-semibold">{error}</p>
          <button
            type="button"
            onClick={loadReports}
            className="inline-flex h-11 items-center justify-center rounded-control bg-accent-catat px-4 text-base font-semibold text-on-accent hover:bg-accent-catat-deep"
          >
            Coba lagi
          </button>
        </div>
      ) : reports.length === 0 ? (
        <section
          aria-labelledby="pendamping-empty-title"
          className="flex flex-col gap-4 rounded-sheet bg-surface-raised p-6 sm:p-8"
        >
          <h2 id="pendamping-empty-title" className="text-xl font-bold text-ink">
            Belum ada laporan yang dibagikan
          </h2>
          <p className="max-w-[60ch] text-base text-ink">
            Beri tahu pemilik warung alamat email Anda di bawah ini, lalu minta mereka membagikan
            laporan dari menu <span className="font-semibold">Buku Kas</span>.
          </p>
          {email && (
            <p className="rounded-control bg-surface px-4 py-3 text-base font-semibold text-ink break-all">
              {email}
            </p>
          )}
          <p className="text-sm text-ink-muted">
            Anda hanya bisa membaca laporan yang sengaja dibagikan pemilik, dan tidak bisa mengubah
            catatan usahanya.
          </p>
        </section>
      ) : (
        <ul aria-label="Daftar laporan yang dibagikan" className="flex flex-col gap-4">
          {reports.map((report) => (
            <li
              key={report.id}
              className="flex flex-col gap-4 rounded-sheet bg-surface-raised p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
            >
              <div className="flex min-w-0 flex-col gap-1.5">
                <div className="flex items-center gap-2 text-ink">
                  <Store aria-hidden="true" className="h-5 w-5 shrink-0 text-accent-catat" />
                  <h2 className="truncate text-xl font-bold text-ink">{report.shopName}</h2>
                </div>
                <p className="text-base text-ink-muted">Pemilik: {report.ownerName}</p>
                <p className="flex items-center gap-2 text-sm text-ink">
                  <Calendar aria-hidden="true" className="h-4 w-4 shrink-0 text-ink-muted" />
                  <span>{formatDateRange(report.rangeStart, report.rangeEnd)}</span>
                </p>
                <p className="flex items-center gap-2 text-sm text-ink-muted">
                  <Clock aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span>Bisa dibaca sampai {formatExpiryDate(report.expiresAt)}</span>
                </p>
              </div>

              <Link
                href={`/pendamping/laporan/${report.id}`}
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-control bg-accent-catat px-5 text-base font-semibold text-on-accent hover:bg-accent-catat-deep"
              >
                Baca laporan
                <ArrowRight aria-hidden="true" className="h-5 w-5" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
