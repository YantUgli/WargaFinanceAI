// Date and period helpers for the cash book.
// Entries carry a local calendar date ("YYYY-MM-DD"); every comparison here is
// a plain string comparison on that format, so no timezone conversion happens.

import { computeTotals, type LedgerEntry, type LedgerTotals } from "./ledger";

export type Period = "hari" | "7hari" | "bulan" | "semua";

export const PERIODS: readonly Period[] = ["hari", "7hari", "bulan", "semua"];

export const PERIOD_LABELS: Record<Period, string> = {
  hari: "Hari ini",
  "7hari": "7 hari",
  bulan: "Bulan ini",
  semua: "Semua",
};

/** Calendar date in the device's own timezone, as "YYYY-MM-DD". */
export function localISODate(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Shifts a "YYYY-MM-DD" date by whole days (negative = earlier). */
export function shiftDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return localISODate(new Date(y, m - 1, d + days));
}

/** First date (inclusive) of a period ending today, or null for "semua". */
export function periodStart(period: Period, today: string): string | null {
  switch (period) {
    case "hari":
      return today;
    case "7hari":
      return shiftDays(today, -6);
    case "bulan":
      return `${today.slice(0, 7)}-01`;
    default:
      return null;
  }
}

export function inPeriod(tanggal: string, period: Period, today: string): boolean {
  const start = periodStart(period, today);
  if (start === null) return true;
  return tanggal >= start && tanggal <= today;
}

/** Number of calendar days the period covers so far (0 for "semua"). */
export function periodDays(period: Period, today: string): number {
  switch (period) {
    case "hari":
      return 1;
    case "7hari":
      return 7;
    case "bulan":
      return Number(today.slice(8, 10));
    default:
      return 0;
  }
}

/** Daily target scaled to the period; null when the period has no target ("semua"). */
export function periodTarget(dailyTarget: number, period: Period, today: string): number | null {
  const days = periodDays(period, today);
  return days > 0 ? dailyTarget * days : null;
}

export function filterByPeriod<T extends LedgerEntry>(entries: readonly T[], period: Period, today: string): T[] {
  return entries.filter((tx) => inPeriod(tx.tanggal, period, today));
}

export function periodTotals(entries: readonly LedgerEntry[], period: Period, today: string): LedgerTotals {
  return computeTotals(filterByPeriod(entries, period, today));
}

export type DayStatusKind = "tembus" | "kurang" | "rugi" | "kosong";

export interface DayStatus {
  kind: DayStatusKind;
  /** Rupiah still missing to reach the target (kurang) or lost (rugi); 0 otherwise */
  gap: number;
}

/** Where one day's profit stands against the daily target. */
export function dayStatus(untung: number, target: number, hasEntries = true): DayStatus {
  if (!hasEntries) return { kind: "kosong", gap: 0 };
  if (untung < 0) return { kind: "rugi", gap: -untung };
  if (untung >= target) return { kind: "tembus", gap: 0 };
  return { kind: "kurang", gap: target - untung };
}

/** Share of the target reached, never negative; may exceed 1. */
export function targetRatio(untung: number, target: number | null): number {
  if (!target || target <= 0) return 0;
  return Math.max(0, untung) / target;
}

/** Consecutive calendar days in `days` ending today (or yesterday, if today has none yet). */
export function consecutiveDays(days: readonly string[], today: string): number {
  const set = new Set(days);
  let cursor = set.has(today) ? today : shiftDays(today, -1);
  let count = 0;
  while (set.has(cursor)) {
    count++;
    cursor = shiftDays(cursor, -1);
  }
  return count;
}
