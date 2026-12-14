// Plain-words cash advice for the Buku Kas summary.
// It never judges the owner with a verdict label or colour: it describes what the
// numbers show over a window long enough to be fair. A single day is too short,
// because a warung often buys stock (kulakan) in the morning before selling.

import { computeTotals, type LedgerEntry } from "./ledger";
import { filterByPeriod, type Period } from "./period";
import { formatRupiah } from "./format";

export type AdviceKind =
  /** Nothing recorded in the window */
  | "kosong"
  /** Money went out but no sales were recorded in the window */
  | "belum-jualan"
  /** Expenses exceeded income in the window */
  | "rugi"
  /** Most of the income went straight back out */
  | "tipis"
  /** Income covers expenses with room to spare */
  | "untung";

export interface CashAdvice {
  kind: AdviceKind;
  /** One or two short sentences, shown as separate paragraphs */
  lines: string[];
}

// The window each period is judged over, and how it is named in a sentence
const WINDOW: Record<Period, { period: Period; name: string }> = {
  hari: { period: "7hari", name: "7 hari terakhir" },
  "7hari": { period: "7hari", name: "7 hari terakhir" },
  bulan: { period: "bulan", name: "bulan ini" },
  semua: { period: "semua", name: "semua catatan" },
};

/** Share of income spent again, above which the margin reads as thin */
export const THIN_MARGIN_RATIO = 0.85;

export function cashAdvice(entries: readonly LedgerEntry[], period: Period, today: string): CashAdvice {
  const lines: string[] = [];

  // On "Hari ini", name the expense-only morning first so it is not read as a problem
  if (period === "hari") {
    const day = computeTotals(filterByPeriod(entries, "hari", today));
    if (day.pemasukan === 0 && day.pengeluaran > 0) {
      lines.push(
        `Hari ini baru ada uang keluar ${formatRupiah(day.pengeluaran)}, belum ada jualan yang dicatat. Wajar kalau pagi ini baru belanja.`,
      );
    }
  }

  const { period: windowPeriod, name } = WINDOW[period];
  const w = computeTotals(filterByPeriod(entries, windowPeriod, today));
  const label = name.charAt(0).toUpperCase() + name.slice(1);

  if (w.pemasukan === 0 && w.pengeluaran === 0) {
    lines.push(`${label} belum ada catatan jualan atau belanja. Catat di Catat, nanti saran muncul di sini.`);
    return { kind: "kosong", lines };
  }

  if (w.pemasukan === 0) {
    lines.push(
      `${label} belum ada jualan yang dicatat, tapi uang keluar sudah ${formatRupiah(w.pengeluaran)}. Kalau ada jualan yang belum dicatat, catat dulu supaya hitungannya benar.`,
    );
    return { kind: "belum-jualan", lines };
  }

  if (w.pengeluaran > w.pemasukan) {
    lines.push(
      `${label} uang keluar ${formatRupiah(w.pengeluaran)}, lebih besar dari uang masuk ${formatRupiah(w.pemasukan)}. Lihat belanja yang paling besar di Riwayat harian.`,
    );
    return { kind: "rugi", lines };
  }

  const keluarPer100 = Math.round((w.pengeluaran / w.pemasukan) * 100);
  if (w.pengeluaran / w.pemasukan > THIN_MARGIN_RATIO) {
    lines.push(
      `${label}, dari setiap Rp 100 uang masuk, Rp ${keluarPer100} keluar lagi untuk belanja dan biaya. Sisa untungnya tipis.`,
    );
    return { kind: "tipis", lines };
  }

  lines.push(
    `${label}, dari setiap Rp 100 uang masuk, Rp ${keluarPer100} keluar untuk belanja dan biaya. Sisanya, Rp ${100 - keluarPer100}, jadi untung.`,
  );
  return { kind: "untung", lines };
}
