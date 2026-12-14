// Server-side date resolution for /api/chat.
// The server's clock is UTC, but owners record in WIB/WITA/WIT, so "today" must
// come from the owner's device (or, failing that, from Asia/Jakarta), never UTC.

import { shiftDays } from "./period";

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Strict "YYYY-MM-DD" that is also a real calendar date (rejects 2026-02-30). */
export function isValidISODate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const m = ISO_DATE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

const jakartaFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Jakarta",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Calendar date in WIB as "YYYY-MM-DD", whatever the server's own timezone is. */
export function jakartaISODate(now: Date = new Date()): string {
  return jakartaFormat.format(now);
}

/**
 * The owner's "today": the device's local date sent by the client when it is a
 * real date within one day of the server's UTC date (covers UTC-12..UTC+14),
 * otherwise today in Asia/Jakarta.
 */
export function resolveLocalDate(localDate: unknown, now: Date = new Date()): string {
  if (isValidISODate(localDate)) {
    const utcToday = now.toISOString().slice(0, 10);
    if (localDate >= shiftDays(utcToday, -1) && localDate <= shiftDays(utcToday, 1)) {
      return localDate;
    }
  }
  return jakartaISODate(now);
}

// Words that mean the owner named a day other than today
const DATE_CUE =
  /\b(kemarin|kmrn|kemaren|lusa|lalu|tanggal|tgl|senin|selasa|rabu|kamis|jumat|sabtu|januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\b|\d{1,2}[/-]\d{1,2}/i;

/**
 * Date to file an AI-parsed entry under. The model's "tanggal" is kept only when
 * the message names a day, the value is a real date and it is not in the future;
 * anything else (no cue, hallucinated or UTC-shifted dates) falls back to `today`.
 */
export function resolveEntryDate(aiDate: unknown, message: string, today: string): string {
  if (!DATE_CUE.test(message)) return today;
  if (!isValidISODate(aiDate) || aiDate > today) return today;
  return aiDate;
}
