import type { SupabaseClient } from "@supabase/supabase-js";
import { parseReportPayload } from "@/lib/reports/parsePayload";
import { MAX_NOTE_LENGTH, type ReportNoteRow, type ReportPayloadV1 } from "@/lib/reports/types";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { formatIndoDate, formatNumber } from "@/lib/format";

export type ApiResult<T> = { data: T; error?: never } | { data?: never; error: string };

const INDO_DATE_FORMAT = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const INDO_DATETIME_FORMAT = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function parseLocalCalendarDate(isoDate: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** Formats an ISO timestamp like `expires_at` as "15 Januari 2027". */
export function formatExpiryDate(isoTimestamp: string): string {
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return isoTimestamp;
  return INDO_DATE_FORMAT.format(dt);
}

/** Formats a report date range in plain Indonesian. */
export function formatDateRange(start: string, end: string): string {
  if (start === end) {
    return formatIndoDate(start);
  }
  const startDt = parseLocalCalendarDate(start);
  const endDt = parseLocalCalendarDate(end);
  if (!startDt || !endDt) {
    return `${start} – ${end}`;
  }
  return `${INDO_DATE_FORMAT.format(startDt)} – ${INDO_DATE_FORMAT.format(endDt)}`;
}

/** Formats a note creation timestamp for display. */
export function formatNoteTime(isoTimestamp: string): string {
  const dt = new Date(isoTimestamp);
  if (Number.isNaN(dt.getTime())) return isoTimestamp;
  return INDO_DATETIME_FORMAT.format(dt);
}

export const REPORT_UNAVAILABLE_MESSAGE =
  "Laporan ini sudah dicabut atau sudah lewat masa berlakunya.";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface SharedReportSummary {
  id: string;
  shopName: string;
  ownerName: string;
  rangeStart: string;
  rangeEnd: string;
  expiresAt: string;
  createdAt: string;
}

export interface SharedReportDetail {
  id: string;
  rangeStart: string;
  rangeEnd: string;
  expiresAt: string;
  createdAt: string;
  payload: ReportPayloadV1;
}

interface PostgresErrorLike {
  code?: unknown;
  status?: unknown;
  name?: unknown;
  message?: unknown;
}

/**
 * Maps Supabase / PostgREST / Postgres errors for pendamping operations into plain Indonesian.
 */
export function mapPendampingApiError(
  error: unknown,
  fallback = "Terjadi kendala saat menghubungi server. Silakan coba lagi.",
): string {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return "Tidak ada sambungan internet. Periksa jaringan Anda lalu coba lagi.";
  }

  const err = (error && typeof error === "object" ? error : {}) as PostgresErrorLike;
  const code = typeof err.code === "string" ? err.code.toUpperCase() : "";
  const status = typeof err.status === "number" ? err.status : undefined;
  const name = typeof err.name === "string" ? err.name.toLowerCase() : "";
  const message =
    typeof error === "string"
      ? error
      : typeof err.message === "string"
        ? err.message
        : "";
  const lower = message.toLowerCase();

  if (
    status === 0 ||
    name.includes("retryablefetch") ||
    /failed to fetch|fetch failed|networkerror|load failed|network request failed|unable to connect|err_internet_disconnected/.test(
      lower,
    )
  ) {
    return "Tidak ada sambungan internet. Periksa jaringan Anda lalu coba lagi.";
  }

  if (code === "PGRST116" || code === "P0002" || code === "22P02" || /not found|0 rows/i.test(lower)) {
    return REPORT_UNAVAILABLE_MESSAGE;
  }

  if (
    code === "42501" ||
    code === "PGRST301" ||
    code === "PGRST302" ||
    /permission denied|row-level security/i.test(lower)
  ) {
    if (/report_notes/i.test(message)) {
      return "Catatan belum bisa dikirim karena laporan sudah dicabut atau sudah lewat masa berlakunya.";
    }
    return "Anda tidak punya izin untuk membuka atau memberi catatan pada laporan ini.";
  }

  if (code === "23514") {
    if (/report_notes_body_check/i.test(message)) {
      return `Catatan harus berisi 1 sampai ${formatNumber(MAX_NOTE_LENGTH)} huruf.`;
    }
    return "Isi catatan belum memenuhi syarat yang ditentukan.";
  }

  if (code === "23503") {
    if (/lesson_id/i.test(message)) {
      return "Materi yang disarankan tidak ditemukan atau belum terbit.";
    }
    if (/report_id/i.test(message)) {
      return REPORT_UNAVAILABLE_MESSAGE;
    }
  }

  return fallback;
}

function getClientOrError():
  | { supabase: SupabaseClient; error?: never }
  | { supabase?: never; error: string } {
  const supabase = getBrowserSupabase();
  if (!supabase) {
    return { error: "Server akun belum disetel. Hubungi pengelola aplikasi." };
  }
  return { supabase };
}

interface RawSharedListRow {
  id: string;
  range_start: string;
  range_end: string;
  expires_at: string;
  created_at: string;
  shop_name: string | null;
  owner_name: string | null;
}

/**
 * Lists active reports shared with the signed-in pendamping, newest first.
 * RLS already restricts rows to `pendamping_id = auth.uid()`, unrevoked, and unexpired.
 */
export async function listSharedWithMe(): Promise<ApiResult<SharedReportSummary[]>> {
  const clientRes = getClientOrError();
  if (clientRes.error !== undefined) return { error: clientRes.error };
  const { supabase } = clientRes;

  try {
    const { data, error } = await supabase
      .from("shared_reports")
      .select(
        "id, range_start, range_end, expires_at, created_at, shop_name:payload->>shopName, owner_name:payload->>ownerName",
      )
      .order("created_at", { ascending: false });

    if (error) {
      return { error: mapPendampingApiError(error, "Gagal memuat daftar laporan.") };
    }

    const rows = (data ?? []) as RawSharedListRow[];
    const summaries: SharedReportSummary[] = rows.map((row) => ({
      id: row.id,
      shopName: typeof row.shop_name === "string" && row.shop_name.trim() ? row.shop_name.trim() : "Warung",
      ownerName:
        typeof row.owner_name === "string" && row.owner_name.trim() ? row.owner_name.trim() : "Pemilik Usaha",
      rangeStart: row.range_start,
      rangeEnd: row.range_end,
      expiresAt: row.expires_at,
      createdAt: row.created_at,
    }));

    return { data: summaries };
  } catch (err) {
    return { error: mapPendampingApiError(err, "Gagal memuat daftar laporan.") };
  }
}

interface RawSharedDetailRow {
  id: string;
  range_start: string;
  range_end: string;
  expires_at: string;
  created_at: string;
  payload: unknown;
}

/**
 * Fetches one shared report by ID and validates/recomputes its payload.
 */
export async function getReport(id: string): Promise<ApiResult<SharedReportDetail>> {
  if (!UUID_RE.test(id)) {
    return { error: REPORT_UNAVAILABLE_MESSAGE };
  }

  const clientRes = getClientOrError();
  if (clientRes.error !== undefined) return { error: clientRes.error };
  const { supabase } = clientRes;

  try {
    const { data, error } = await supabase
      .from("shared_reports")
      .select("id, range_start, range_end, expires_at, created_at, payload")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return { error: mapPendampingApiError(error, "Gagal memuat laporan.") };
    }

    if (!data) {
      return { error: REPORT_UNAVAILABLE_MESSAGE };
    }

    const row = data as RawSharedDetailRow;
    const parsed = parseReportPayload(row.payload);
    if (!parsed) {
      return { error: "Isi laporan ini tidak bisa dibaca karena formatnya tidak lengkap." };
    }

    return {
      data: {
        id: row.id,
        rangeStart: row.range_start,
        rangeEnd: row.range_end,
        expiresAt: row.expires_at,
        createdAt: row.created_at,
        payload: parsed,
      },
    };
  } catch (err) {
    return { error: mapPendampingApiError(err, "Gagal memuat laporan.") };
  }
}

/**
 * Lists notes for a shared report, oldest first.
 */
export async function listNotes(reportId: string): Promise<ApiResult<ReportNoteRow[]>> {
  if (!UUID_RE.test(reportId)) {
    return { error: REPORT_UNAVAILABLE_MESSAGE };
  }

  const clientRes = getClientOrError();
  if (clientRes.error !== undefined) return { error: clientRes.error };
  const { supabase } = clientRes;

  try {
    const { data, error } = await supabase
      .from("report_notes")
      .select("id, report_id, author_id, body, lesson_id, created_at")
      .eq("report_id", reportId)
      .order("created_at", { ascending: true });

    if (error) {
      return { error: mapPendampingApiError(error, "Gagal memuat catatan laporan.") };
    }

    return { data: (data ?? []) as ReportNoteRow[] };
  } catch (err) {
    return { error: mapPendampingApiError(err, "Gagal memuat catatan laporan.") };
  }
}

/**
 * Adds a pendamping note (with an optional suggested lesson) to an active shared report.
 */
export async function addNote(
  reportId: string,
  body: string,
  lessonId: string | null,
): Promise<ApiResult<ReportNoteRow>> {
  if (!UUID_RE.test(reportId)) {
    return { error: REPORT_UNAVAILABLE_MESSAGE };
  }

  const trimmed = body.trim();
  if (!trimmed) {
    return { error: "Tulis catatan terlebih dahulu sebelum mengirim." };
  }
  if (trimmed.length > MAX_NOTE_LENGTH) {
    return { error: `Catatan paling panjang ${formatNumber(MAX_NOTE_LENGTH)} huruf.` };
  }

  const clientRes = getClientOrError();
  if (clientRes.error !== undefined) return { error: clientRes.error };
  const { supabase } = clientRes;

  try {
    const { data, error } = await supabase
      .from("report_notes")
      .insert({
        report_id: reportId,
        body: trimmed,
        lesson_id: lessonId || null,
      })
      .select("id, report_id, author_id, body, lesson_id, created_at")
      .single();

    if (error || !data) {
      return { error: mapPendampingApiError(error, "Gagal mengirim catatan.") };
    }

    return { data: data as ReportNoteRow };
  } catch (err) {
    return { error: mapPendampingApiError(err, "Gagal mengirim catatan.") };
  }
}
