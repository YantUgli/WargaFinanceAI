"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Pencil, Plus, Search, Share2, Trash2 } from "lucide-react";
import { useChatStore, Transaction } from "../chat/chatStore";
import TransactionEditForm from "../chat/TransactionEditForm";
import { categoryLabel, computeTotals, isPersonalWithdrawal, type TxType } from "@/lib/ledger";
import {
  PERIODS,
  PERIOD_LABELS,
  dayStatus,
  filterByPeriod,
  localISODate,
  periodTarget,
  type Period,
} from "@/lib/period";
import { formatIndoDate, formatRupiah, formatTypedAmount } from "@/lib/format";
import PanelLayout from "../workspace/PanelLayout";
import LembarHariIni from "../workspace/LembarHariIni";
import Amount from "../workspace/Amount";
import { cashAdvice } from "@/lib/advice";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { ReportNoteRow } from "@/lib/reports/types";
import {
  listMyReports,
  listNotes,
  type OwnerSharedReportSummary,
} from "../reports/ownerReportsApi";
import ShareReportPanel from "../reports/ShareReportPanel";
import SharedReportsList from "../reports/SharedReportsList";

const UNDO_WINDOW_MS = 6000;

const LEMBAR_LABELS: Record<Period, string> = {
  hari: "Untung hari ini",
  "7hari": "Untung 7 hari terakhir",
  bulan: "Untung bulan ini",
  semua: "Untung semua catatan",
};

type View = "ringkasan" | "riwayat";

export default function DashboardUI() {
  const {
    transactions,
    targetLaba,
    targetIsSet,
    setTargetLaba,
    addTransaction,
    deleteTransaction,
    restoreTransaction,
    updateTransaction,
    user,
  } = useChatStore();

  const [period, setPeriod] = useState<Period>("hari");
  const [view, setView] = useState<View>("ringkasan");
  const viewTabRefs = useRef<Record<View, HTMLButtonElement | null>>({ ringkasan: null, riwayat: null });

  // Manual entry
  const [showAddForm, setShowAddForm] = useState(false);
  const [manualDesk, setManualDesk] = useState("");
  const [manualNom, setManualNom] = useState("");
  const [manualType, setManualType] = useState<TxType>("pemasukan");
  const [manualCat, setManualCat] = useState("penjualan");
  const [manualDate, setManualDate] = useState(() => localISODate());
  const [manualNomError, setManualNomError] = useState("");
  const manualNomRef = useRef<HTMLInputElement | null>(null);

  // Filters
  const [filterType, setFilterType] = useState<"all" | TxType>("all");
  const [filterCat, setFilterCat] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  // Target editing (inside the field)
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetDigits, setTargetDigits] = useState(String(targetLaba));
  const [targetError, setTargetError] = useState("");
  const [targetSaved, setTargetSaved] = useState(false);
  const targetInputRef = useRef<HTMLInputElement | null>(null);
  const targetButtonRef = useRef<HTMLButtonElement | null>(null);

  // Row actions
  const [deleteIdConfirm, setDeleteIdConfirm] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [undoItem, setUndoItem] = useState<{ tx: Transaction; index: number } | null>(null);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sharing reports with Pendamping
  const [showSharePanel, setShowSharePanel] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [sharedReports, setSharedReports] = useState<OwnerSharedReportSummary[]>([]);
  const [notesByReportId, setNotesByReportId] = useState<Record<string, ReportNoteRow[]>>({});
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportsError, setReportsError] = useState("");
  const supabaseConfigured = isSupabaseConfigured();
  const canUseShare = Boolean(user && !user.isDemo && supabaseConfigured);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const loadSharedReports = useCallback(async () => {
    if (!canUseShare || !isOnline) return;
    setReportsLoading(true);
    setReportsError("");

    const reportsRes = await listMyReports();
    if (reportsRes.error !== undefined) {
      setReportsLoading(false);
      setReportsError(reportsRes.error);
      return;
    }

    const reports = reportsRes.data;
    setSharedReports(reports);

    if (reports.length === 0) {
      setNotesByReportId({});
      setReportsLoading(false);
      return;
    }

    const notesRes = await listNotes(reports.map((r) => r.id));
    if (notesRes.error !== undefined) {
      setReportsLoading(false);
      return;
    }

    const grouped: Record<string, ReportNoteRow[]> = {};
    for (const note of notesRes.data) {
      (grouped[note.report_id] ||= []).push(note);
    }
    setNotesByReportId(grouped);
    setReportsLoading(false);
  }, [canUseShare, isOnline]);

  useEffect(() => {
    if (!canUseShare) {
      setSharedReports([]);
      setNotesByReportId({});
      setReportsError("");
      setReportsLoading(false);
      setShowSharePanel(false);
      return;
    }
    if (!isOnline) return;
    void loadSharedReports();
  }, [canUseShare, isOnline, user?.email, loadSharedReports]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (editingTarget) targetInputRef.current?.focus();
  }, [editingTarget]);

  useEffect(() => {
    if (!targetSaved) return;
    const t = setTimeout(() => setTargetSaved(false), 4000);
    return () => clearTimeout(t);
  }, [targetSaved]);

  const today = localISODate();
  const inPeriod = filterByPeriod(transactions, period, today);
  const totals = computeTotals(inPeriod);
  const target = targetIsSet ? periodTarget(targetLaba, period, today) : null;

  // Category sums for the period
  const sumOf = (pred: (t: Transaction) => boolean) => inPeriod.filter(pred).reduce((s, t) => s + t.nominal, 0);
  const categories = [
    { label: "Penjualan", value: sumOf((t) => t.tipe === "pemasukan" && t.kategori === "penjualan"), tone: "income" as const },
    { label: "Bahan Baku", value: sumOf((t) => t.tipe === "pengeluaran" && t.kategori === "bahan_baku"), tone: "expense" as const },
    { label: "Operasional", value: sumOf((t) => t.tipe === "pengeluaran" && t.kategori === "operasional"), tone: "expense" as const },
    { label: "Prive", value: sumOf(isPersonalWithdrawal), tone: "muted" as const },
  ];
  const categoryMax = Math.max(1, ...categories.map((c) => c.value));

  // Plain-words advice, judged over a window long enough to be fair
  const advice = cashAdvice(transactions, period, today);

  // History: period + filters, grouped by day (newest first)
  const filtered = inPeriod.filter((tx) => {
    const q = searchTerm.toLowerCase();
    return (
      (filterType === "all" || tx.tipe === filterType) &&
      (filterCat === "all" || tx.kategori === filterCat) &&
      (tx.deskripsi.toLowerCase().includes(q) || categoryLabel(tx.kategori).toLowerCase().includes(q))
    );
  });
  const dayGroups = Object.entries(
    filtered.reduce<Record<string, Transaction[]>>((acc, tx) => {
      (acc[tx.tanggal] ||= []).push(tx);
      return acc;
    }, {})
  )
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, txs]) => {
      // Day status always uses the whole day, not just the filtered rows
      const dayTotals = computeTotals(transactions.filter((t) => t.tanggal === date));
      return { date, txs, dayTotals };
    });

  const handleSaveTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(targetDigits);
    if (!Number.isFinite(num) || num <= 0) {
      setTargetError("Isi target dalam rupiah, lebih dari Rp 0.");
      targetInputRef.current?.focus();
      return;
    }
    setTargetLaba(num);
    setTargetError("");
    setEditingTarget(false);
    setTargetSaved(true);
    requestAnimationFrame(() => targetButtonRef.current?.focus());
  };

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    const nominalNum = Number(manualNom.replace(/\D/g, ""));
    const desc = manualDesk.trim();
    if (!desc) return; // the required attribute already flags an empty description
    if (!Number.isFinite(nominalNum) || nominalNum <= 0) {
      setManualNomError("Isi nominal dalam rupiah, lebih dari Rp 0. Contoh: 150000");
      manualNomRef.current?.focus();
      return;
    }
    setManualNomError("");
    addTransaction(desc, nominalNum, manualType, manualCat, manualDate);
    setManualDesk("");
    setManualNom("");
    setShowAddForm(false);
  };

  // Deletes a record and offers a short undo window
  const handleDelete = (id: string) => {
    const removed = deleteTransaction(id);
    setDeleteIdConfirm(null);
    if (!removed) return;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoItem(removed);
    undoTimerRef.current = setTimeout(() => setUndoItem(null), UNDO_WINDOW_MS);
  };

  const handleUndoDelete = () => {
    if (!undoItem) return;
    restoreTransaction(undoItem.tx, undoItem.index);
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndoItem(null);
  };

  const onViewKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next: View = view === "ringkasan" ? "riwayat" : "ringkasan";
    setView(next);
    viewTabRefs.current[next]?.focus();
  };

  const inputClass =
    "h-12 w-full rounded-control border-[1.5px] border-line-strong bg-surface-raised px-3 text-base text-ink outline-none focus:border-accent-bukukas";
  const labelClass = "mb-1 block text-sm font-semibold text-ink-muted";

  const field = (
    <div className="flex flex-col gap-5">
      <h1 className="sr-only">Buku Kas</h1>
      <div role="group" aria-label="Periode" className="grid grid-cols-4 gap-1 rounded-full bg-black/15 p-1">
        {PERIODS.map((p) => (
          <button
            key={p}
            type="button"
            aria-pressed={period === p}
            onClick={() => setPeriod(p)}
            className={`h-10 rounded-full px-1 text-sm font-semibold ${
              period === p ? "bg-surface-raised text-accent-bukukas" : "text-on-accent hover:bg-white/15"
            }`}
          >
            {PERIOD_LABELS[p]}
          </button>
        ))}
      </div>

      <LembarHariIni
        id="lembar-bukukas"
        label={LEMBAR_LABELS[period]}
        untung={totals.untungBersih}
        target={target}
        noTargetNote={period === "semua" ? "Tanpa target: mencakup semua tanggal" : "Target harian belum diatur"}
        note={user?.isDemo ? "Data contoh" : undefined}
      />

      {/* Daily target: live formatted, with saved feedback */}
      <div className="border-t border-white/25 pt-4">
        {editingTarget ? (
          <form onSubmit={handleSaveTarget} className="flex flex-col gap-2">
            <label htmlFor="target-harian" className="text-sm font-semibold text-on-accent-muted">
              Target untung harian (Rp)
            </label>
            <div className="flex gap-2">
              <input
                id="target-harian"
                ref={targetInputRef}
                type="text"
                inputMode="numeric"
                value={formatTypedAmount(targetDigits)}
                onChange={(e) => {
                  setTargetDigits(e.target.value.replace(/\D/g, ""));
                  if (targetError) setTargetError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    setEditingTarget(false);
                    requestAnimationFrame(() => targetButtonRef.current?.focus());
                  }
                }}
                aria-invalid={targetError ? true : undefined}
                aria-describedby={targetError ? "target-harian-error" : undefined}
                className="amount h-12 min-w-0 flex-1 rounded-control border-0 bg-surface-raised px-4 text-amount-note text-ink outline-none"
              />
              <button type="submit" className="h-12 rounded-control bg-surface-raised px-4 text-base font-bold text-accent-bukukas hover:bg-accent-bukukas-tint">
                Simpan
              </button>
            </div>
            {targetError && (
              <p id="target-harian-error" className="text-sm font-semibold text-on-accent">
                {targetError}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                setEditingTarget(false);
                requestAnimationFrame(() => targetButtonRef.current?.focus());
              }}
              className="self-start text-sm font-semibold text-on-accent underline underline-offset-4"
            >
              Batal
            </button>
          </form>
        ) : (
          <div className="flex items-center justify-between gap-3">
            <p className="text-base">
              <span className="text-on-accent-muted">Target harian </span>
              {targetIsSet ? <span className="font-semibold">{formatRupiah(targetLaba)}</span> : <span>belum diatur</span>}
            </p>
            <button
              ref={targetButtonRef}
              type="button"
              onClick={() => {
                setTargetDigits(String(targetLaba));
                setEditingTarget(true);
              }}
              className="h-11 shrink-0 rounded-full border border-white/60 px-4 text-sm font-semibold hover:bg-white/15"
            >
              {targetIsSet ? "Ubah target" : "Atur target"}
            </button>
          </div>
        )}
        <p role="status" className="mt-2 min-h-5 text-sm font-semibold">
          {targetSaved ? "Target tersimpan." : ""}
        </p>
      </div>
    </div>
  );

  return (
    <PanelLayout mode="page" field={field} fieldLabel="Lembar buku kas">
      <div className="mx-auto max-w-3xl px-4 pb-10 pt-4 lg:px-10 lg:pt-8">
        {/* Two views of the same period */}
        <div role="tablist" aria-label="Tampilan buku kas" className="flex gap-6 border-b border-line">
          {(["ringkasan", "riwayat"] as const).map((v) => (
            <button
              key={v}
              ref={(el) => {
                viewTabRefs.current[v] = el;
              }}
              type="button"
              role="tab"
              id={`view-${v}`}
              aria-selected={view === v}
              aria-controls={`view-panel-${v}`}
              tabIndex={view === v ? 0 : -1}
              onClick={() => setView(v)}
              onKeyDown={onViewKeyDown}
              className={`relative h-12 text-base font-bold ${view === v ? "text-accent-bukukas" : "text-ink-muted hover:text-ink"}`}
            >
              {v === "ringkasan" ? "Ringkasan" : "Riwayat harian"}
              {view === v && <span aria-hidden="true" className="absolute inset-x-0 -bottom-px h-[3px] rounded-t-full bg-accent-bukukas" />}
            </button>
          ))}
        </div>

        {view === "ringkasan" ? (
          <div id="view-panel-ringkasan" role="tabpanel" aria-labelledby="view-ringkasan" className="flex flex-col gap-10 pt-6">
            {/* The sum, one right-aligned column */}
            <section aria-labelledby="hitungan-title">
              <h2 id="hitungan-title" className="text-xl font-bold">
                Hitungan {PERIOD_LABELS[period].toLowerCase()}
              </h2>
              <dl className="mt-3">
                <div className="flex items-baseline justify-between gap-4 py-2.5">
                  <dt className="text-base">
                    Total Penjualan
                    {totals.modalMasuk > 0 && (
                      <span className="block text-sm text-ink-muted">Di luar suntikan modal {formatRupiah(totals.modalMasuk)}</span>
                    )}
                  </dt>
                  <dd className="text-right text-income">
                    <Amount value={totals.pemasukan} size="row" signed />
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 border-t border-line py-2.5">
                  <dt className="text-base">
                    Total Pengeluaran
                    {totals.prive > 0 && (
                      <span className="block text-sm text-ink-muted">Di luar uang pribadi (prive) {formatRupiah(totals.prive)}</span>
                    )}
                  </dt>
                  <dd className="text-right text-expense">
                    <Amount value={-totals.pengeluaran} size="row" />
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 border-t-2 border-ink py-2.5">
                  <dt className="text-base font-bold">Keuntungan Bersih</dt>
                  <dd className={`text-right ${totals.untungBersih < 0 ? "text-expense" : "text-ink"}`}>
                    <Amount value={totals.untungBersih} size="row" />
                  </dd>
                </div>
              </dl>
            </section>

            <section aria-labelledby="kategori-title">
              <h2 id="kategori-title" className="text-xl font-bold">
                Uang per kategori
              </h2>
              {inPeriod.length === 0 ? (
                <p className="mt-3 text-base text-ink-muted">Data transaksi masih kosong. Laporan belum terbentuk.</p>
              ) : (
                <ul className="mt-3 flex flex-col gap-4">
                  {categories.map((c) => (
                    <li key={c.label}>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-base">{c.label}</span>
                        <Amount value={c.value} size="note" className={c.value === 0 ? "text-ink-muted" : ""} />
                      </div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-sunk">
                        <div
                          className={`h-full rounded-full motion-safe:transition-[width] motion-safe:duration-300 ${
                            c.tone === "income" ? "bg-income" : c.tone === "expense" ? "bg-expense" : "bg-ink-muted"
                          }`}
                          style={{ width: `${(c.value / categoryMax) * 100}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="saran-title" className="rounded-sheet bg-surface-raised p-5">
              <h2 id="saran-title" className="text-xl font-bold">
                Saran Keuangan WargaFinance
              </h2>
              {advice.lines.map((line) => (
                <p key={line} className="mt-2 max-w-[65ch] text-base leading-relaxed text-ink">
                  {line}
                </p>
              ))}
            </section>

            <section aria-labelledby="bagikan-title" className="flex flex-col gap-4">
              {user?.isDemo ? (
                <>
                  <h2 id="bagikan-title" className="text-xl font-bold">
                    Bagikan ke pendamping
                  </h2>
                  <p className="rounded-sheet bg-surface-raised p-4 text-base text-ink-muted">
                    Mode demo tidak bisa membagikan laporan. Daftar atau masuk dengan akun Anda untuk mencoba fitur ini.
                  </p>
                </>
              ) : !supabaseConfigured ? (
                <>
                  <h2 id="bagikan-title" className="text-xl font-bold">
                    Bagikan ke pendamping
                  </h2>
                  <p className="rounded-sheet bg-surface-raised p-4 text-base text-ink-muted">
                    Fitur berbagi laporan ke pendamping belum tersedia saat ini.
                  </p>
                </>
              ) : !isOnline ? (
                <>
                  <h2 id="bagikan-title" className="text-xl font-bold">
                    Bagikan ke pendamping
                  </h2>
                  <p className="rounded-sheet bg-surface-raised p-4 text-base text-ink-muted">
                    Sedang offline. Sambungkan ke internet untuk membagikan laporan atau melihat catatan pendamping.
                  </p>
                  {sharedReports.length > 0 && (
                    <SharedReportsList
                      reports={sharedReports}
                      notesByReportId={notesByReportId}
                      loading={reportsLoading}
                      loadError={reportsError}
                      isOnline={isOnline}
                      onRetry={() => void loadSharedReports()}
                      onRevoked={(updated) =>
                        setSharedReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
                      }
                    />
                  )}
                </>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 id="bagikan-title" className="text-xl font-bold">
                      Laporan untuk pendamping
                    </h2>
                    <button
                      type="button"
                      onClick={() => setShowSharePanel((v) => !v)}
                      aria-expanded={showSharePanel}
                      aria-controls="share-report-form"
                      className="flex h-12 w-full items-center justify-center gap-2 rounded-control bg-accent-bukukas px-4 text-base font-semibold text-on-accent hover:bg-accent-bukukas-deep sm:w-auto"
                    >
                      <Share2 aria-hidden="true" className="h-5 w-5" />
                      {showSharePanel ? "Tutup formulir" : "Bagikan ke pendamping"}
                    </button>
                  </div>

                  {showSharePanel && user && (
                    <ShareReportPanel
                      entries={transactions}
                      ownerName={user.ownerName}
                      shopName={user.shopName}
                      ownerEmail={user.email}
                      onClose={() => setShowSharePanel(false)}
                      onShared={(created) => {
                        setSharedReports((prev) => [created, ...prev.filter((r) => r.id !== created.id)]);
                      }}
                    />
                  )}

                  <SharedReportsList
                    reports={sharedReports}
                    notesByReportId={notesByReportId}
                    loading={reportsLoading}
                    loadError={reportsError}
                    isOnline={isOnline}
                    onRetry={() => void loadSharedReports()}
                    onRevoked={(updated) =>
                      setSharedReports((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
                    }
                  />
                </>
              )}
            </section>
          </div>
        ) : (
          <div id="view-panel-riwayat" role="tabpanel" aria-labelledby="view-riwayat" className="flex flex-col gap-6 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-bold">Riwayat {PERIOD_LABELS[period].toLowerCase()}</h2>
              <button
                type="button"
                onClick={() => setShowAddForm(!showAddForm)}
                aria-expanded={showAddForm}
                aria-controls="manual-form"
                className="flex h-11 items-center gap-2 rounded-control bg-accent-bukukas px-4 text-base font-semibold text-on-accent hover:bg-accent-bukukas-deep"
              >
                <Plus aria-hidden="true" className="h-5 w-5" />
                {showAddForm ? "Sembunyikan Form" : "Tambah Transaksi Manual"}
              </button>
            </div>

            {showAddForm && (
              <form
                id="manual-form"
                onSubmit={handleAddManual}
                className="grid grid-cols-1 gap-4 rounded-sheet bg-surface-raised p-4 sm:grid-cols-2"
              >
                <div className="sm:col-span-2">
                  <label htmlFor="manual-desc" className={labelClass}>
                    Deskripsi Transaksi
                  </label>
                  <input
                    id="manual-desc"
                    type="text"
                    placeholder="Contoh: Jual ayam penyet 10 porsi..."
                    value={manualDesk}
                    onChange={(e) => setManualDesk(e.target.value)}
                    className={inputClass}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="manual-nominal" className={labelClass}>
                    Nominal
                  </label>
                  <input
                    id="manual-nominal"
                    ref={manualNomRef}
                    type="text"
                    inputMode="numeric"
                    placeholder="Contoh: 150000"
                    value={manualNom}
                    onChange={(e) => {
                      setManualNom(e.target.value);
                      if (manualNomError) setManualNomError("");
                    }}
                    aria-invalid={manualNomError ? true : undefined}
                    aria-describedby={manualNomError ? "manual-nominal-error" : undefined}
                    className={`${inputClass} ${manualNomError ? "border-expense" : ""}`}
                    required
                  />
                  {manualNomError && (
                    <p id="manual-nominal-error" className="mt-1 text-sm text-expense">
                      {manualNomError}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="manual-date" className={labelClass}>
                    Hari/Tanggal
                  </label>
                  <input
                    id="manual-date"
                    type="date"
                    value={manualDate}
                    max={today}
                    onChange={(e) => setManualDate(e.target.value)}
                    className={inputClass}
                    required
                  />
                </div>
                <div>
                  <label htmlFor="manual-type" className={labelClass}>
                    Tipe
                  </label>
                  <select
                    id="manual-type"
                    value={manualType}
                    onChange={(e) => {
                      const next = e.target.value as TxType;
                      setManualType(next);
                      setManualCat(next === "pemasukan" ? "penjualan" : "bahan_baku");
                    }}
                    className={inputClass}
                  >
                    <option value="pemasukan">Pemasukan (Uang Masuk)</option>
                    <option value="pengeluaran">Pengeluaran (Uang Keluar)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="manual-cat" className={labelClass}>
                    Kategori
                  </label>
                  <select id="manual-cat" value={manualCat} onChange={(e) => setManualCat(e.target.value)} className={inputClass}>
                    {manualType === "pemasukan" ? (
                      <>
                        <option value="penjualan">Penjualan Barang / Jasa</option>
                        <option value="modal_masuk">Suntikan Dana Modal</option>
                        <option value="lain_lain">Lain-Lain Pendapatan</option>
                      </>
                    ) : (
                      <>
                        <option value="bahan_baku">Bahan Baku (Kulakan)</option>
                        <option value="operasional">Operasional (Gas/Token/Sewa)</option>
                        <option value="pribadi">Pengeluaran Pribadi (Prive)</option>
                        <option value="kerugian">Kerugian Barang Rusak</option>
                        <option value="lain_lain">Lain-Lain Sektor</option>
                      </>
                    )}
                  </select>
                </div>
                <div className="flex justify-end sm:col-span-2">
                  <button
                    type="submit"
                    className="h-12 rounded-control bg-accent-bukukas px-6 text-base font-semibold text-on-accent hover:bg-accent-bukukas-deep"
                  >
                    Simpan
                  </button>
                </div>
              </form>
            )}

            {/* Filters */}
            <div role="group" aria-label="Saring catatan" className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_1.4fr]">
              <div>
                <label htmlFor="filter-type" className={labelClass}>
                  Jenis
                </label>
                <select
                  id="filter-type"
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value as "all" | TxType)}
                  className={inputClass}
                >
                  <option value="all">Semua Alur Kas</option>
                  <option value="pemasukan">Tampilkan Pemasukan</option>
                  <option value="pengeluaran">Tampilkan Pengeluaran</option>
                </select>
              </div>
              <div>
                <label htmlFor="filter-cat" className={labelClass}>
                  Kategori
                </label>
                <select id="filter-cat" value={filterCat} onChange={(e) => setFilterCat(e.target.value)} className={inputClass}>
                  <option value="all">Semua Kategori</option>
                  <option value="penjualan">Penjualan</option>
                  <option value="modal_masuk">Suntikan Modal</option>
                  <option value="bahan_baku">Bahan Baku</option>
                  <option value="operasional">Operasional</option>
                  <option value="pribadi">Pribadi (Prive)</option>
                  <option value="kerugian">Kerugian</option>
                  <option value="lain_lain">Lain-Lain</option>
                </select>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label htmlFor="filter-search" className={labelClass}>
                  Cari
                </label>
                <div className="relative">
                  <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
                  <input
                    id="filter-search"
                    type="search"
                    placeholder="Cari deskripsi (contoh: 'minyak', 'penjualan')..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={`${inputClass} pl-10`}
                  />
                </div>
              </div>
            </div>

            {dayGroups.length === 0 ? (
              <p className="rounded-sheet bg-surface-raised p-6 text-base text-ink-muted">
                {transactions.length === 0
                  ? "Belum ada transaksi. Ketik jualan atau pengeluaran pertama di tab Catat, atau tambah manual di atas."
                  : "Tidak ada catatan yang cocok dengan periode dan saringan ini."}
              </p>
            ) : (
              <div className="flex flex-col gap-8">
                {dayGroups.map(({ date, txs, dayTotals }) => {
                  const status = dayStatus(dayTotals.untungBersih, targetLaba);
                  return (
                    <section key={date} aria-labelledby={`day-${date}`}>
                      <div className="flex items-baseline justify-between gap-3 border-b-2 border-ink pb-2">
                        <h3 id={`day-${date}`} className="text-lg font-bold">
                          {formatIndoDate(date)}
                        </h3>
                        <Amount
                          value={dayTotals.untungBersih}
                          size="row"
                          className={dayTotals.untungBersih < 0 ? "text-expense" : "text-ink"}
                        />
                      </div>
                      {/* Day status on its own row */}
                      <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2 text-sm">
                        <span
                          className={`font-bold ${
                            status.kind === "tembus" ? "text-income" : status.kind === "rugi" ? "text-expense" : "text-ink"
                          }`}
                        >
                          {!targetIsSet
                            ? "Untung bersih hari itu"
                            : status.kind === "tembus"
                              ? "Tembus target"
                              : status.kind === "rugi"
                                ? `Rugi ${formatRupiah(status.gap)}`
                                : `Kurang ${formatRupiah(status.gap)} dari target`}
                        </span>
                        <span className="text-ink-muted">
                          Uang masuk {formatRupiah(dayTotals.kasMasuk)} · Uang keluar {formatRupiah(dayTotals.kasKeluar)}
                        </span>
                      </p>
                      <ul className="divide-y divide-line rounded-sheet bg-surface-raised">
                        {txs.map((tx) =>
                          editingId === tx.id ? (
                            <li key={tx.id} className="p-4">
                              <TransactionEditForm
                                initial={{ deskripsi: tx.deskripsi, nominal: tx.nominal, tipe: tx.tipe, kategori: tx.kategori, tanggal: tx.tanggal }}
                                onCancel={() => setEditingId(null)}
                                onSave={(draft) => {
                                  updateTransaction(tx.id, draft);
                                  setEditingId(null);
                                }}
                              />
                            </li>
                          ) : (
                            <li key={tx.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 pb-1 pl-4 pr-1 pt-3">
                              <p className="text-base leading-snug">{tx.deskripsi}</p>
                              <Amount
                                value={tx.tipe === "pemasukan" ? tx.nominal : -tx.nominal}
                                size="row"
                                signed
                                className={`pr-3 text-right ${tx.tipe === "pemasukan" ? "text-income" : "text-expense"}`}
                              />
                              <p className="text-sm text-ink-muted">{categoryLabel(tx.kategori)}</p>
                              {deleteIdConfirm === tx.id ? (
                                <div className="flex shrink-0 items-center justify-end gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(tx.id)}
                                    className="h-11 rounded-control bg-expense px-3 text-sm font-bold text-on-accent hover:brightness-110"
                                  >
                                    Yakin?
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteIdConfirm(null)}
                                    className="h-11 rounded-control px-3 text-sm font-semibold text-ink hover:bg-surface-sunk"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <div className="flex shrink-0 justify-end">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDeleteIdConfirm(null);
                                      setEditingId(tx.id);
                                    }}
                                    aria-label={`Ubah ${tx.deskripsi}`}
                                    className="flex h-11 w-11 items-center justify-center rounded-control text-ink-muted hover:bg-surface-sunk hover:text-ink"
                                  >
                                    <Pencil aria-hidden="true" className="h-5 w-5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteIdConfirm(tx.id)}
                                    aria-label={`Hapus ${tx.deskripsi}`}
                                    className="flex h-11 w-11 items-center justify-center rounded-control text-ink-muted hover:bg-expense-tint hover:text-expense"
                                  >
                                    <Trash2 aria-hidden="true" className="h-5 w-5" />
                                  </button>
                                </div>
                              )}
                            </li>
                          )
                        )}
                      </ul>
                    </section>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Undo toast after a delete, above the bottom tab bar on phones */}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 lg:bottom-6">
        {undoItem && (
          <div className="pointer-events-auto flex items-center gap-3 rounded-control bg-ink py-1 pl-4 pr-1 text-base text-on-accent shadow-[0_8px_24px_-8px_rgb(26_34_48/0.5)]">
            <span>Transaksi dihapus</span>
            <button
              type="button"
              onClick={handleUndoDelete}
              className="h-11 rounded-control px-3 font-bold underline underline-offset-4 hover:bg-white/10 focus-visible:outline-on-accent"
            >
              Urungkan
            </button>
          </div>
        )}
      </div>
    </PanelLayout>
  );
}
