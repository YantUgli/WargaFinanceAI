"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Amount from "@/features/workspace/Amount";
import { formatIndoDate, formatRupiah } from "@/lib/format";
import { categoryLabel, computeTotals, type LedgerEntry } from "@/lib/ledger";
import type { ReportNoteRow } from "@/lib/reports/types";
import NotesPanel from "./NotesPanel";
import {
  formatDateRange,
  formatExpiryDate,
  getReport,
  listNotes,
  type SharedReportDetail,
} from "./pendampingApi";

interface ReportViewProps {
  reportId: string;
}

/**
 * Read-only view of a shared report for a pendamping: shows owner/shop info,
 * the Buku Kas profit headline & cash totals, daily grouped entries (newest
 * first), and the pendamping notes panel. Never offers edit/delete/add controls.
 */
export default function ReportView({ reportId }: ReportViewProps) {
  const [detail, setDetail] = useState<SharedReportDetail | null>(null);
  const [notes, setNotes] = useState<ReportNoteRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    const [reportRes, notesRes] = await Promise.all([
      getReport(reportId),
      listNotes(reportId),
    ]);

    if (reportRes.error !== undefined) {
      setDetail(null);
      setError(reportRes.error);
      setLoading(false);
      return;
    }

    setDetail(reportRes.data);
    setNotes(notesRes.data ?? []);
    setLoading(false);
  }, [reportId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const dayGroups = useMemo(() => {
    if (!detail) return [];
    const grouped = detail.payload.entries.reduce<Record<string, LedgerEntry[]>>((acc, tx) => {
      (acc[tx.tanggal] ||= []).push(tx);
      return acc;
    }, {});
    return Object.entries(grouped)
      .sort(([a], [b]) => b.localeCompare(a))
      .map(([date, entries]) => ({
        date,
        entries,
        dayTotals: computeTotals(entries),
      }));
  }, [detail]);

  const backLink = (
    <Link
      href="/pendamping"
      className="inline-flex h-11 w-fit items-center gap-2 rounded-control px-2 text-base font-semibold text-accent-catat hover:bg-accent-catat-tint"
    >
      <ArrowLeft aria-hidden="true" className="h-5 w-5" />
      Kembali ke daftar laporan
    </Link>
  );

  if (loading) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-5">
        {backLink}
        <div role="status" className="rounded-sheet bg-surface-raised p-6 text-base text-ink-muted">
          Memuat laporan...
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-5">
        {backLink}
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-sheet bg-expense-tint p-6 text-expense"
        >
          <p className="text-base font-semibold">
            {error ?? "Laporan ini sudah dicabut atau sudah lewat masa berlakunya."}
          </p>
        </div>
      </div>
    );
  }

  const { payload } = detail;
  const { totals } = payload;
  const shopName = payload.shopName || "Warung";
  const ownerName = payload.ownerName || "Pemilik Usaha";

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 pb-8">
      {backLink}

      <section className="flex flex-col gap-1.5">
        <h1 className="text-2xl font-bold leading-tight text-ink">{shopName}</h1>
        <p className="text-base text-ink">
          Pemilik: <span className="font-semibold">{ownerName}</span>
        </p>
        <p className="text-base text-ink-muted">
          Periode: {formatDateRange(payload.range.start, payload.range.end)}
        </p>
        <p className="text-sm text-ink-muted">
          Salinan laporan yang dipilih pemilik untuk dibagikan · Bisa dibaca sampai{" "}
          {formatExpiryDate(detail.expiresAt)}
        </p>
      </section>

      <section
        aria-labelledby="report-headline-title"
        className="flex flex-col gap-4 rounded-sheet bg-surface-raised p-5 sm:p-6"
      >
        <div>
          <h2 id="report-headline-title" className="text-sm font-semibold text-ink-muted">
            Untung bersih periode ini
          </h2>
          <p className="mt-1 leading-none">
            <Amount
              value={totals.untungBersih}
              size="lembar"
              className={totals.untungBersih < 0 ? "text-expense" : "text-ink"}
            />
          </p>
        </div>

        <dl className="border-t border-line pt-2">
          <div className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-base text-ink">Uang masuk usaha</dt>
            <dd className="text-right text-income">
              <Amount value={totals.pemasukan} size="row" signed />
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-t border-line py-2.5">
            <dt className="text-base text-ink">Uang keluar usaha</dt>
            <dd className="text-right text-expense">
              <Amount value={-totals.pengeluaran} size="row" />
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-t border-line py-2.5">
            <dt className="text-sm text-ink-muted">
              Suntikan modal
              <span className="block text-xs">Tidak dihitung sebagai untung usaha</span>
            </dt>
            <dd className="text-right text-ink-muted">
              <Amount value={totals.modalMasuk} size="note" />
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-4 border-t border-line py-2.5">
            <dt className="text-sm text-ink-muted">
              Uang pribadi (prive)
              <span className="block text-xs">Tidak dihitung sebagai biaya usaha</span>
            </dt>
            <dd className="text-right text-ink-muted">
              <Amount value={totals.prive} size="note" />
            </dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="report-entries-title" className="flex flex-col gap-5">
        <h2 id="report-entries-title" className="text-xl font-bold text-ink">
          Catatan harian
        </h2>

        {dayGroups.length === 0 ? (
          <p className="rounded-sheet bg-surface-raised p-6 text-base text-ink-muted">
            Belum ada catatan transaksi pada rentang tanggal ini.
          </p>
        ) : (
          <div className="flex flex-col gap-6">
            {dayGroups.map(({ date, entries, dayTotals }) => (
              <section key={date} aria-labelledby={`report-day-${date}`}>
                <div className="flex items-baseline justify-between gap-3 border-b-2 border-ink pb-2">
                  <h3 id={`report-day-${date}`} className="text-lg font-bold text-ink">
                    {formatIndoDate(date)}
                  </h3>
                  <Amount
                    value={dayTotals.untungBersih}
                    size="row"
                    className={dayTotals.untungBersih < 0 ? "text-expense" : "text-ink"}
                  />
                </div>
                <p className="py-2 text-sm text-ink-muted">
                  Uang masuk {formatRupiah(dayTotals.kasMasuk)} · Uang keluar{" "}
                  {formatRupiah(dayTotals.kasKeluar)}
                </p>
                <ul className="divide-y divide-line rounded-sheet bg-surface-raised">
                  {entries.map((tx) => (
                    <li
                      key={tx.id}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <p className="text-base leading-snug text-ink">{tx.deskripsi}</p>
                        <p className="text-sm text-ink-muted">
                          {categoryLabel(tx.kategori)} ·{" "}
                          {tx.tipe === "pemasukan" ? "Uang masuk" : "Uang keluar"}
                        </p>
                      </div>
                      <Amount
                        value={tx.tipe === "pemasukan" ? tx.nominal : -tx.nominal}
                        size="row"
                        signed
                        className={`text-right ${tx.tipe === "pemasukan" ? "text-income" : "text-expense"}`}
                      />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </section>

      <NotesPanel reportId={detail.id} initialNotes={notes} />
    </div>
  );
}
