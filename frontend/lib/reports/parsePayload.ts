import { computeTotals, normalizeEntry, type LedgerEntry, type TxType } from "@/lib/ledger";
import { MAX_REPORT_ENTRIES, type ReportPayloadV1 } from "./types";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function isValidISODate(value: unknown): value is string {
  if (typeof value !== "string" || !ISO_DATE_RE.test(value)) {
    return false;
  }
  const [year, month, day] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

function isTxType(value: unknown): value is TxType {
  return value === "pemasukan" || value === "pengeluaran";
}

function parseEntry(raw: unknown): LedgerEntry | null {
  if (!isPlainRecord(raw)) {
    return null;
  }

  const id = typeof raw.id === "string" ? raw.id.trim() : "";
  const deskripsi = typeof raw.deskripsi === "string" ? raw.deskripsi.trim() : "";
  const kategori = typeof raw.kategori === "string" ? raw.kategori.trim() : "";

  if (!id || !deskripsi || !kategori) {
    return null;
  }

  if (!isTxType(raw.tipe)) {
    return null;
  }

  if (
    typeof raw.nominal !== "number" ||
    !Number.isFinite(raw.nominal) ||
    !Number.isInteger(raw.nominal) ||
    raw.nominal < 0
  ) {
    return null;
  }

  if (!isValidISODate(raw.tanggal)) {
    return null;
  }

  return normalizeEntry({
    id,
    deskripsi,
    nominal: raw.nominal === 0 ? 0 : raw.nominal,
    tipe: raw.tipe,
    kategori,
    tanggal: raw.tanggal,
  });
}

/**
 * Validates and normalizes untrusted `shared_reports.payload` JSONB (v1).
 * Drops malformed entries rather than rejecting the whole report, and always
 * recomputes `totals` from surviving entries instead of trusting stored totals.
 */
export function parseReportPayload(raw: unknown): ReportPayloadV1 | null {
  if (!isPlainRecord(raw)) {
    return null;
  }

  if (raw.version !== 1) {
    return null;
  }

  if (typeof raw.shopName !== "string" || typeof raw.ownerName !== "string") {
    return null;
  }

  if (!isPlainRecord(raw.range)) {
    return null;
  }
  const { start, end } = raw.range;
  if (!isValidISODate(start) || !isValidISODate(end) || start > end) {
    return null;
  }

  if (!Array.isArray(raw.entries)) {
    return null;
  }

  const entries: LedgerEntry[] = [];
  for (const item of raw.entries) {
    if (entries.length >= MAX_REPORT_ENTRIES) {
      break;
    }
    const parsed = parseEntry(item);
    if (parsed) {
      entries.push(parsed);
    }
  }

  return {
    version: 1,
    shopName: raw.shopName.trim(),
    ownerName: raw.ownerName.trim(),
    range: { start, end },
    totals: computeTotals(entries),
    entries,
  };
}
