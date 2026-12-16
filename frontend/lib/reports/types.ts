import type { LedgerEntry, LedgerTotals } from "@/lib/ledger";

/** Expiry choices the owner can pick when sharing (enforced again by the share_report RPC). */
export const SHARE_EXPIRY_DAYS = [7, 30, 90] as const;
export type ShareExpiryDays = (typeof SHARE_EXPIRY_DAYS)[number];

/** Most entries one snapshot may carry (enforced again by a check constraint). */
export const MAX_REPORT_ENTRIES = 2000;

/** Longest note a pendamping may write (enforced again by a check constraint). */
export const MAX_NOTE_LENGTH = 1000;

/**
 * Snapshot of part of an owner's cash book, built on the owner's device and
 * stored in shared_reports.payload. Version 1 of the contract in
 * .bayen/specs/roles.md §4 "Pendamping".
 */
export interface ReportPayloadV1 {
  version: 1;
  shopName: string;
  ownerName: string;
  range: { start: string; end: string };
  totals: LedgerTotals;
  entries: LedgerEntry[];
}

export type ReportPayload = ReportPayloadV1;

/** Row of public.shared_reports as the API returns it. payload is null once revoked. */
export interface SharedReportRow {
  id: string;
  owner_id: string;
  pendamping_id: string;
  pendamping_email: string;
  range_start: string;
  range_end: string;
  expires_at: string;
  revoked_at: string | null;
  payload: unknown;
  created_at: string;
}

/** Row of public.report_notes as the API returns it. */
export interface ReportNoteRow {
  id: string;
  report_id: string;
  author_id: string;
  body: string;
  lesson_id: string | null;
  created_at: string;
}

export type SharedReportStatus = "active" | "revoked" | "expired";

export function sharedReportStatus(
  report: Pick<SharedReportRow, "revoked_at" | "expires_at">,
  now: Date = new Date(),
): SharedReportStatus {
  if (report.revoked_at) return "revoked";
  if (new Date(report.expires_at).getTime() <= now.getTime()) return "expired";
  return "active";
}
