"use client";

import React, { useRef, useState } from "react";
import type { LedgerEntry } from "@/lib/ledger";
import { formatIndoDate } from "@/lib/format";
import { localISODate } from "@/lib/period";
import { buildReportPayload } from "@/lib/reports/buildPayload";
import { RANGE_PRESETS, resolvePresetRange, type RangePreset } from "@/lib/reports/rangePresets";
import { SHARE_EXPIRY_DAYS, type ShareExpiryDays } from "@/lib/reports/types";
import Amount from "../workspace/Amount";
import { shareReport, type OwnerSharedReportSummary } from "./ownerReportsApi";

interface ShareReportPanelProps {
  entries: readonly LedgerEntry[];
  ownerName: string;
  shopName: string;
  ownerEmail: string;
  onShared: (report: OwnerSharedReportSummary) => void;
  onClose?: () => void;
}

const EMAIL_FORMAT_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ShareReportPanel({
  entries,
  ownerName,
  shopName,
  ownerEmail,
  onShared,
  onClose,
}: ShareReportPanelProps) {
  const today = localISODate();
  const initialRange = resolvePresetRange("7hari", today);

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [preset, setPreset] = useState<RangePreset>("7hari");
  const [customStart, setCustomStart] = useState(initialRange.start);
  const [customEnd, setCustomEnd] = useState(initialRange.end);
  const [expiresInDays, setExpiresInDays] = useState<ShareExpiryDays>(30);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [successInfo, setSuccessInfo] = useState<{ email: string; expiresDateText: string } | null>(null);

  const emailInputRef = useRef<HTMLInputElement | null>(null);

  const activeRange =
    preset === "custom"
      ? { start: customStart, end: customEnd }
      : resolvePresetRange(preset, today);

  const payloadResult = buildReportPayload({
    entries,
    ownerName,
    shopName,
    rangeStart: activeRange.start,
    rangeEnd: activeRange.end,
  });

  const handleSelectPreset = (next: RangePreset) => {
    setSubmitError("");
    if (next === "custom" && preset !== "custom") {
      const current = resolvePresetRange(preset, today);
      setCustomStart(current.start);
      setCustomEnd(current.end);
    }
    setPreset(next);
  };

  const getPayloadFailureMessage = (reason: "empty" | "too_many" | "bad_range"): string => {
    if (reason === "empty") {
      return "Belum ada catatan transaksi di rentang tanggal ini. Pilih rentang lain atau catat transaksi lebih dulu.";
    }
    if (reason === "too_many") {
      return "Catatan di rentang tanggal ini lebih dari 2.000 baris. Pilih rentang tanggal yang lebih pendek.";
    }
    if (!activeRange.start || !activeRange.end) {
      return "Pilih tanggal mulai dan tanggal selesai yang valid.";
    }
    if (activeRange.end < activeRange.start) {
      return "Tanggal selesai harus sama atau setelah tanggal mulai.";
    }
    return "Rentang tanggal maksimal 366 hari.";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    setSuccessInfo(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setEmailError("Isi alamat email pendamping terlebih dahulu.");
      emailInputRef.current?.focus();
      return;
    }
    if (!EMAIL_FORMAT_RE.test(trimmedEmail)) {
      setEmailError("Format email belum benar. Contoh: nama@email.com");
      emailInputRef.current?.focus();
      return;
    }
    if (ownerEmail && trimmedEmail.toLowerCase() === ownerEmail.trim().toLowerCase()) {
      setEmailError("Masukkan email pendamping, bukan email Anda sendiri.");
      emailInputRef.current?.focus();
      return;
    }
    setEmailError("");

    if (!payloadResult.ok) {
      setSubmitError(getPayloadFailureMessage(payloadResult.reason));
      return;
    }

    setSubmitting(true);
    const res = await shareReport({
      pendampingEmail: trimmedEmail,
      rangeStart: activeRange.start,
      rangeEnd: activeRange.end,
      expiresInDays,
      payload: payloadResult.payload,
    });
    setSubmitting(false);

    if (res.error !== undefined) {
      setSubmitError(res.error);
      return;
    }

    const expiryLocalDate = localISODate(new Date(res.data.expires_at));
    setSuccessInfo({
      email: res.data.pendamping_email,
      expiresDateText: formatIndoDate(expiryLocalDate),
    });
    setEmail("");
    onShared(res.data);
  };

  const inputClass =
    "h-12 w-full rounded-control border-[1.5px] border-line-strong bg-surface-raised px-3 text-base text-ink outline-none focus:border-accent-bukukas";
  const labelClass = "mb-1.5 block text-sm font-semibold text-ink-muted";

  return (
    <form
      id="share-report-form"
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-5 rounded-sheet bg-surface-raised p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-bold text-ink">Kirim ringkasan buku kas</h3>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="h-11 shrink-0 rounded-control px-3 text-sm font-semibold text-accent-bukukas hover:bg-accent-bukukas-tint"
          >
            Tutup
          </button>
        )}
      </div>

      <div>
        <label htmlFor="share-pendamping-email" className={labelClass}>
          Email pendamping
        </label>
        <input
          id="share-pendamping-email"
          ref={emailInputRef}
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="contoh: anak@email.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (emailError) setEmailError("");
            if (submitError) setSubmitError("");
          }}
          aria-invalid={emailError ? true : undefined}
          aria-describedby={emailError ? "share-pendamping-email-error" : undefined}
          className={`${inputClass} ${emailError ? "border-expense" : ""}`}
        />
        {emailError && (
          <p id="share-pendamping-email-error" className="mt-1.5 text-sm font-semibold text-expense">
            {emailError}
          </p>
        )}
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className={labelClass}>Rentang tanggal</legend>
        <div className="grid grid-cols-2 gap-2">
          {RANGE_PRESETS.map((option) => {
            const active = preset === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleSelectPreset(option.id)}
                className={`min-h-11 rounded-control px-3 py-2 text-sm font-semibold ${
                  active
                    ? "bg-accent-bukukas text-on-accent"
                    : "border-[1.5px] border-line-strong bg-surface-raised text-ink hover:border-accent-bukukas"
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {preset === "custom" && (
          <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
            <div>
              <label htmlFor="share-range-start" className={labelClass}>
                Dari tanggal
              </label>
              <input
                id="share-range-start"
                type="date"
                value={customStart}
                onChange={(e) => {
                  setCustomStart(e.target.value);
                  if (submitError) setSubmitError("");
                }}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="share-range-end" className={labelClass}>
                Sampai tanggal
              </label>
              <input
                id="share-range-end"
                type="date"
                value={customEnd}
                onChange={(e) => {
                  setCustomEnd(e.target.value);
                  if (submitError) setSubmitError("");
                }}
                className={inputClass}
              />
            </div>
          </div>
        )}
      </fieldset>

      <fieldset>
        <legend className={labelClass}>Berlaku selama</legend>
        <div className="grid grid-cols-3 gap-2">
          {SHARE_EXPIRY_DAYS.map((days) => {
            const active = expiresInDays === days;
            return (
              <button
                key={days}
                type="button"
                aria-pressed={active}
                onClick={() => setExpiresInDays(days)}
                className={`min-h-11 rounded-control px-3 text-sm font-semibold ${
                  active
                    ? "bg-accent-bukukas text-on-accent"
                    : "border-[1.5px] border-line-strong bg-surface-raised text-ink hover:border-accent-bukukas"
                }`}
              >
                {days} hari
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Plain preview of exactly what will be sent before the owner presses send */}
      <div className="rounded-control bg-surface p-4">
        <p className="text-base font-bold text-ink">Yang akan dikirim</p>
        {payloadResult.ok ? (
          <>
            <dl className="mt-3 flex flex-col gap-2 text-base">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-ink-muted">Warung / Usaha</dt>
                <dd className="text-right font-semibold text-ink">
                  {payloadResult.payload.shopName || payloadResult.payload.ownerName || "Usaha Anda"}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-ink-muted">Rentang</dt>
                <dd className="text-right font-semibold text-ink">
                  {activeRange.start === activeRange.end
                    ? formatIndoDate(activeRange.start)
                    : `${formatIndoDate(activeRange.start)} – ${formatIndoDate(activeRange.end)}`}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-ink-muted">Jumlah catatan</dt>
                <dd className="text-right font-semibold text-ink">
                  {payloadResult.payload.entries.length} catatan
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 border-t border-line pt-2">
                <dt className="text-ink-muted">Untung bersih</dt>
                <dd
                  className={`text-right ${
                    payloadResult.payload.totals.untungBersih < 0 ? "text-expense" : "text-ink"
                  }`}
                >
                  <Amount value={payloadResult.payload.totals.untungBersih} size="note" />
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-ink-muted">Uang masuk</dt>
                <dd className="text-right text-income">
                  <Amount value={payloadResult.payload.totals.kasMasuk} size="note" signed />
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-ink-muted">Uang keluar</dt>
                <dd className="text-right text-expense">
                  <Amount value={-payloadResult.payload.totals.kasKeluar} size="note" />
                </dd>
              </div>
            </dl>
            <p className="mt-3 border-t border-line pt-3 text-sm text-ink-muted">
              Pendamping hanya bisa membaca. Buku kas di HP Anda tidak berubah, dan Anda bisa mencabutnya kapan saja.
            </p>
          </>
        ) : (
          <p
            className={`mt-2 text-sm font-semibold ${
              payloadResult.reason === "empty" ? "text-ink-muted" : "text-expense"
            }`}
          >
            {getPayloadFailureMessage(payloadResult.reason)}
          </p>
        )}
      </div>

      {submitError && (
        <p role="alert" className="rounded-control bg-expense-tint px-4 py-3 text-sm font-semibold text-expense">
          {submitError}
        </p>
      )}

      {successInfo && (
        <p role="status" className="rounded-control bg-income-tint px-4 py-3 text-sm font-semibold text-income">
          Laporan berhasil dibagikan ke {successInfo.email}. Berlaku sampai {successInfo.expiresDateText}.
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting || !payloadResult.ok}
          className="h-12 w-full rounded-control bg-accent-bukukas px-5 text-base font-semibold text-on-accent hover:bg-accent-bukukas-deep disabled:cursor-not-allowed disabled:bg-surface-sunk disabled:text-ink-muted sm:w-auto"
        >
          {submitting ? "Mengirim..." : "Bagikan laporan"}
        </button>
      </div>
    </form>
  );
}
