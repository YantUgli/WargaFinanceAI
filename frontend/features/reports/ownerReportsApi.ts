import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ReportNoteRow,
  ReportPayloadV1,
  ShareExpiryDays,
  SharedReportRow,
} from "@/lib/reports/types";
import { getBrowserSupabase } from "@/lib/supabase/client";

export type ApiResult<T> = { data: T; error?: never } | { data?: never; error: string };

/** Summary row returned by owner queries (excludes `payload` to keep responses light). */
export type OwnerSharedReportSummary = Omit<SharedReportRow, "payload">;

export interface ShareReportInput {
  pendampingEmail: string;
  rangeStart: string;
  rangeEnd: string;
  expiresInDays: ShareExpiryDays;
  payload: ReportPayloadV1;
}

interface PostgresErrorLike {
  code?: unknown;
  status?: unknown;
  name?: unknown;
  message?: unknown;
  details?: unknown;
  hint?: unknown;
}

const REPORT_SUMMARY_COLUMNS =
  "id, owner_id, pendamping_id, pendamping_email, range_start, range_end, expires_at, revoked_at, created_at";

/**
 * Maps Supabase / PostgREST / Postgres errors for owner report sharing into plain Indonesian.
 */
export function mapOwnerReportError(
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

  if (code === "P0002" || /pendamping dengan email ini belum terdaftar/i.test(message)) {
    return "Pendamping dengan email ini belum terdaftar. Minta beliau daftar sebagai Pendamping lebih dulu.";
  }

  if (code === "22023") {
    if (/too many active reports/i.test(message)) {
      return "Laporan aktif yang Anda bagikan sudah mencapai batas (20 laporan). Cabut salah satu laporan yang masih aktif terlebih dahulu.";
    }
    if (/expires_in_days/i.test(message)) {
      return "Pilihan masa berlaku laporan hanya 7, 30, atau 90 hari.";
    }
  }

  if (code === "23514") {
    if (/shared_reports_range_max_days_check/i.test(message)) {
      return "Rentang tanggal terlalu panjang (maksimal 366 hari).";
    }
    if (/shared_reports_range_check/i.test(message)) {
      return "Tanggal selesai harus sama atau setelah tanggal mulai.";
    }
    if (/shared_reports_payload_shape_check/i.test(message)) {
      return "Isi laporan terlalu banyak atau belum lengkap untuk dikirim.";
    }
    return "Data laporan belum memenuhi syarat yang ditentukan.";
  }

  if (
    code === "42501" ||
    code === "PGRST301" ||
    code === "PGRST302" ||
    /permission denied|row-level security|already revoked/i.test(lower)
  ) {
    if (/already revoked/i.test(lower)) {
      return "Laporan ini sudah dicabut sebelumnya.";
    }
    return "Anda tidak punya izin untuk membagikan atau mengubah laporan ini.";
  }

  return fallback;
}

function getClientOrError():
  | { supabase: SupabaseClient; error?: never }
  | { supabase?: never; error: string } {
  const supabase = getBrowserSupabase();
  if (!supabase) {
    return { error: "Fitur berbagi laporan belum tersedia saat ini." };
  }
  return { supabase };
}

function toSummary(row: SharedReportRow): OwnerSharedReportSummary {
  return {
    id: row.id,
    owner_id: row.owner_id,
    pendamping_id: row.pendamping_id,
    pendamping_email: row.pendamping_email,
    range_start: row.range_start,
    range_end: row.range_end,
    expires_at: row.expires_at,
    revoked_at: row.revoked_at,
    created_at: row.created_at,
  };
}

/**
 * Shares a date-range cash book snapshot with one registered Pendamping via `share_report` RPC.
 */
export async function shareReport(input: ShareReportInput): Promise<ApiResult<OwnerSharedReportSummary>> {
  const clientRes = getClientOrError();
  if (clientRes.error !== undefined) return { error: clientRes.error };
  const { supabase } = clientRes;

  try {
    const { data, error } = await supabase.rpc("share_report", {
      p_pendamping_email: input.pendampingEmail.trim().toLowerCase(),
      p_range_start: input.rangeStart,
      p_range_end: input.rangeEnd,
      p_expires_in_days: input.expiresInDays,
      p_payload: input.payload,
    });

    if (error || !data) {
      return { error: mapOwnerReportError(error, "Gagal membagikan laporan.") };
    }

    const row = (Array.isArray(data) ? data[0] : data) as SharedReportRow | undefined;
    if (!row) {
      return { error: "Gagal membagikan laporan." };
    }

    return { data: toSummary(row) };
  } catch (err) {
    return { error: mapOwnerReportError(err, "Gagal membagikan laporan.") };
  }
}

/**
 * Lists reports shared by the signed-in owner (newest first, without payload).
 */
export async function listMyReports(): Promise<ApiResult<OwnerSharedReportSummary[]>> {
  const clientRes = getClientOrError();
  if (clientRes.error !== undefined) return { error: clientRes.error };
  const { supabase } = clientRes;

  try {
    const { data, error } = await supabase
      .from("shared_reports")
      .select(REPORT_SUMMARY_COLUMNS)
      .order("created_at", { ascending: false });

    if (error) {
      return { error: mapOwnerReportError(error, "Gagal memuat daftar laporan yang dibagikan.") };
    }

    return { data: (data ?? []) as OwnerSharedReportSummary[] };
  } catch (err) {
    return { error: mapOwnerReportError(err, "Gagal memuat daftar laporan yang dibagikan.") };
  }
}

/**
 * Revokes an active shared report immediately (DB trigger clears the stored copy).
 */
export async function revokeReport(id: string): Promise<ApiResult<OwnerSharedReportSummary>> {
  const clientRes = getClientOrError();
  if (clientRes.error !== undefined) return { error: clientRes.error };
  const { supabase } = clientRes;

  try {
    const { data, error } = await supabase
      .from("shared_reports")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", id)
      .select(REPORT_SUMMARY_COLUMNS)
      .single();

    if (error || !data) {
      return { error: mapOwnerReportError(error, "Gagal mencabut laporan.") };
    }

    return { data: data as OwnerSharedReportSummary };
  } catch (err) {
    return { error: mapOwnerReportError(err, "Gagal mencabut laporan.") };
  }
}

/**
 * Fetches notes left by Pendamping for the given shared report IDs.
 */
export async function listNotes(reportIds: readonly string[]): Promise<ApiResult<ReportNoteRow[]>> {
  if (reportIds.length === 0) {
    return { data: [] };
  }

  const clientRes = getClientOrError();
  if (clientRes.error !== undefined) return { error: clientRes.error };
  const { supabase } = clientRes;

  try {
    const { data, error } = await supabase
      .from("report_notes")
      .select("id, report_id, author_id, body, lesson_id, created_at")
      .in("report_id", [...reportIds])
      .order("created_at", { ascending: false });

    if (error) {
      return { error: mapOwnerReportError(error, "Gagal memuat catatan pendamping.") };
    }

    return { data: (data ?? []) as ReportNoteRow[] };
  } catch (err) {
    return { error: mapOwnerReportError(err, "Gagal memuat catatan pendamping.") };
  }
}
