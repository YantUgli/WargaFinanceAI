import { computeTotals, type LedgerEntry } from "@/lib/ledger";
import { MAX_REPORT_ENTRIES, type ReportPayloadV1 } from "./types";

export const MAX_REPORT_RANGE_DAYS = 366;

export interface BuildReportPayloadInput {
  /**
   * Ledger entries from the owner's store.
   * Note: the store's `transactions` array already excludes chat drafts
   * (`txStatus: "draft"`), so only confirmed cash-book entries are passed here.
   */
  entries: readonly LedgerEntry[];
  ownerName: string;
  shopName: string;
  rangeStart: string;
  rangeEnd: string;
}

export type BuildReportPayloadFailureReason = "empty" | "too_many" | "bad_range";

export type BuildReportPayloadResult =
  | { ok: true; payload: ReportPayloadV1 }
  | { ok: false; reason: BuildReportPayloadFailureReason };

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

/** Parses a strict "YYYY-MM-DD" calendar date into UTC epoch days, or null if invalid. */
function parseCalendarDayNumber(iso: string): number | null {
  const match = ISO_DATE_RE.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() + 1 !== month ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return ms / MS_PER_DAY;
}

/** Picks only the six LedgerEntry fields so extra client metadata never leaks into the snapshot. */
function stripExtraEntryFields(entry: LedgerEntry): LedgerEntry {
  return {
    id: entry.id,
    deskripsi: entry.deskripsi,
    nominal: entry.nominal,
    tipe: entry.tipe,
    kategori: entry.kategori,
    tanggal: entry.tanggal,
  };
}

/**
 * Builds a version-1 report snapshot for the inclusive `[rangeStart, rangeEnd]` window.
 */
export function buildReportPayload(input: BuildReportPayloadInput): BuildReportPayloadResult {
  const startDay = parseCalendarDayNumber(input.rangeStart);
  const endDay = parseCalendarDayNumber(input.rangeEnd);

  if (startDay === null || endDay === null) {
    return { ok: false, reason: "bad_range" };
  }

  const spanDays = endDay - startDay;
  if (spanDays < 0 || spanDays > MAX_REPORT_RANGE_DAYS) {
    return { ok: false, reason: "bad_range" };
  }

  const inRange = input.entries
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => entry.tanggal >= input.rangeStart && entry.tanggal <= input.rangeEnd);

  if (inRange.length === 0) {
    return { ok: false, reason: "empty" };
  }

  if (inRange.length > MAX_REPORT_ENTRIES) {
    return { ok: false, reason: "too_many" };
  }

  inRange.sort((a, b) => {
    if (a.entry.tanggal < b.entry.tanggal) return -1;
    if (a.entry.tanggal > b.entry.tanggal) return 1;
    return a.index - b.index;
  });

  const cleanEntries = inRange.map(({ entry }) => stripExtraEntryFields(entry));
  const totals = computeTotals(cleanEntries);

  return {
    ok: true,
    payload: {
      version: 1,
      shopName: input.shopName.trim(),
      ownerName: input.ownerName.trim(),
      range: {
        start: input.rangeStart,
        end: input.rangeEnd,
      },
      totals,
      entries: cleanEntries,
    },
  };
}
