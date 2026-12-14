"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { categoriesFor, categoryLabel, type TxType } from "@/lib/ledger";
import { localISODate } from "@/lib/period";
import { isValidISODate } from "@/lib/serverDate";

export interface TransactionDraft {
  deskripsi: string;
  nominal: number;
  tipe: TxType;
  kategori: string;
  /** "YYYY-MM-DD", never later than today */
  tanggal: string;
}

interface Props {
  initial: TransactionDraft;
  onSave: (draft: TransactionDraft) => void;
  onCancel: () => void;
  /** Single-column layout for narrow containers such as a chat bubble */
  compact?: boolean;
}

const fieldClass =
  "h-11 w-full rounded-control border-[1.5px] border-line-strong bg-surface-raised px-3 text-base text-ink outline-none focus:border-field";
const labelClass = "mb-1 block text-sm font-semibold text-ink-muted";

// Inline correction form shared by the chat receipt and the ledger table
export default function TransactionEditForm({ initial, onSave, onCancel, compact = false }: Props) {
  const uid = useId();
  const [deskripsi, setDeskripsi] = useState(initial.deskripsi);
  const [nominal, setNominal] = useState(String(initial.nominal));
  const [tipe, setTipe] = useState<TxType>(initial.tipe);
  const [kategori, setKategori] = useState(initial.kategori);
  const [tanggal, setTanggal] = useState(initial.tanggal);
  const [nominalError, setNominalError] = useState("");
  const [deskripsiError, setDeskripsiError] = useState("");
  const [tanggalError, setTanggalError] = useState("");
  const firstFieldRef = useRef<HTMLInputElement | null>(null);
  const nominalRef = useRef<HTMLInputElement | null>(null);
  const tanggalRef = useRef<HTMLInputElement | null>(null);
  const today = localISODate();

  useEffect(() => {
    firstFieldRef.current?.focus();
  }, []);

  const options = categoriesFor(tipe);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const desc = deskripsi.trim();
    const nom = Number(nominal.replace(/\D/g, ""));
    const descErr = desc ? "" : "Deskripsi tidak boleh kosong.";
    const nomErr = Number.isFinite(nom) && nom > 0 ? "" : "Isi nominal dalam rupiah, lebih dari Rp 0.";
    const dateErr = !isValidISODate(tanggal)
      ? "Pilih tanggal transaksi."
      : tanggal > today
        ? "Tanggal tidak boleh lewat dari hari ini."
        : "";
    setDeskripsiError(descErr);
    setNominalError(nomErr);
    setTanggalError(dateErr);
    if (descErr) {
      firstFieldRef.current?.focus();
      return;
    }
    if (nomErr) {
      nominalRef.current?.focus();
      return;
    }
    if (dateErr) {
      tanggalRef.current?.focus();
      return;
    }
    onSave({
      deskripsi: desc,
      nominal: nom,
      tipe,
      kategori: options.includes(kategori) ? kategori : options[0],
      tanggal,
    });
  };

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onCancel();
        }
      }}
      aria-label="Ubah transaksi"
      className={`grid gap-3 text-left ${compact ? "grid-cols-1" : "grid-cols-1 items-start md:grid-cols-12"}`}
    >
      <div className={compact ? "" : "md:col-span-5"}>
        <label htmlFor={`${uid}-desc`} className={labelClass}>Deskripsi</label>
        <input
          id={`${uid}-desc`}
          ref={firstFieldRef}
          type="text"
          value={deskripsi}
          onChange={(e) => {
            setDeskripsi(e.target.value);
            if (deskripsiError) setDeskripsiError("");
          }}
          aria-invalid={deskripsiError ? true : undefined}
          aria-describedby={deskripsiError ? `${uid}-desc-error` : undefined}
          className={fieldClass}
        />
        {deskripsiError && (
          <p id={`${uid}-desc-error`} className="mt-1 text-sm text-expense">{deskripsiError}</p>
        )}
      </div>

      <div className={compact ? "" : "md:col-span-3"}>
        <label htmlFor={`${uid}-nom`} className={labelClass}>Nominal (Rp)</label>
        <input
          id={`${uid}-nom`}
          ref={nominalRef}
          type="text"
          inputMode="numeric"
          value={nominal}
          onChange={(e) => {
            setNominal(e.target.value.replace(/\D/g, ""));
            if (nominalError) setNominalError("");
          }}
          aria-invalid={nominalError ? true : undefined}
          aria-describedby={nominalError ? `${uid}-nom-error` : undefined}
          className={`${fieldClass} amount text-amount-note ${nominalError ? "border-expense" : ""}`}
        />
        {nominalError && (
          <p id={`${uid}-nom-error`} className="mt-1 text-sm text-expense">{nominalError}</p>
        )}
      </div>

      <div className={compact ? "" : "md:col-span-4"}>
        <label htmlFor={`${uid}-tgl`} className={labelClass}>Tanggal</label>
        <input
          id={`${uid}-tgl`}
          ref={tanggalRef}
          type="date"
          value={tanggal}
          max={today}
          onChange={(e) => {
            setTanggal(e.target.value);
            if (tanggalError) setTanggalError("");
          }}
          aria-invalid={tanggalError ? true : undefined}
          aria-describedby={tanggalError ? `${uid}-tgl-error` : undefined}
          className={`${fieldClass} ${tanggalError ? "border-expense" : ""}`}
        />
        {tanggalError && (
          <p id={`${uid}-tgl-error`} className="mt-1 text-sm text-expense">{tanggalError}</p>
        )}
      </div>

      <div className={compact ? "grid grid-cols-2 gap-2" : "md:col-span-8 grid grid-cols-2 gap-2"}>
        <div>
          <label htmlFor={`${uid}-tipe`} className={labelClass}>Tipe</label>
          <select
            id={`${uid}-tipe`}
            value={tipe}
            onChange={(e) => {
              const next = e.target.value as TxType;
              setTipe(next);
              if (!categoriesFor(next).includes(kategori)) setKategori(categoriesFor(next)[0]);
            }}
            className={fieldClass}
          >
            <option value="pemasukan">Uang Masuk</option>
            <option value="pengeluaran">Uang Keluar</option>
          </select>
        </div>
        <div>
          <label htmlFor={`${uid}-kat`} className={labelClass}>Kategori</label>
          <select
            id={`${uid}-kat`}
            value={options.includes(kategori) ? kategori : options[0]}
            onChange={(e) => setKategori(e.target.value)}
            className={fieldClass}
          >
            {options.map((k) => (
              <option key={k} value={k}>{categoryLabel(k)}</option>
            ))}
          </select>
        </div>
      </div>

      <div className={`flex items-center justify-end gap-2 ${compact ? "" : "md:col-span-4 md:pt-6"}`}>
        <button
          type="button"
          onClick={onCancel}
          className="h-11 rounded-control border border-line-strong px-4 text-base font-semibold text-ink hover:bg-surface-sunk"
        >
          Batal
        </button>
        <button
          type="submit"
          className="h-11 rounded-control bg-field px-4 text-base font-semibold text-on-accent hover:bg-field-deep"
        >
          Simpan
        </button>
      </div>
    </form>
  );
}
