import type { SupabaseClient } from "@supabase/supabase-js";
import type { Module } from "@/features/education/types";
import type { LessonRow, LessonVersionRow } from "@/lib/lessons/types";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { pickLatestVersion, validateLessonSlug } from "./lessonStatus";

export type ApiResult<T> = { data: T; error?: never } | { data?: never; error: string };

export interface AdminLessonSummary {
  lesson: LessonRow;
  versions: LessonVersionRow[];
  latestVersion: LessonVersionRow | null;
  publishedVersion: LessonVersionRow | null;
}

export interface AdminLessonDetail {
  lesson: LessonRow;
  versions: LessonVersionRow[];
  authorNamesById: Record<string, string>;
}

interface PostgresErrorLike {
  code?: unknown;
  status?: unknown;
  name?: unknown;
  message?: unknown;
  details?: unknown;
  hint?: unknown;
}

/**
 * Maps Supabase / PostgREST / Postgres errors for admin lesson operations into plain Indonesian.
 */
export function mapLessonApiError(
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

  if (code === "22023") {
    if (/sources must not be empty/i.test(message)) {
      return "Belum bisa terbit: sumber rujukan belum diisi.";
    }
    if (/checked_at is required/i.test(message)) {
      return "Belum bisa terbit: tanggal cek fakta belum diisi.";
    }
    if (/does not belong to lesson/i.test(message)) {
      return "Versi yang dipilih tidak cocok dengan materi ini.";
    }
    if (/required/i.test(message)) {
      return "Data materi atau versi belum lengkap.";
    }
  }

  if (code === "P0002" || /lesson .* not found/i.test(message)) {
    return "Materi tidak ditemukan di server.";
  }

  if (code === "42501" || code === "PGRST301" || code === "PGRST302" || /permission denied|row-level security/i.test(lower)) {
    if (/lesson\.publish/i.test(message)) {
      return "Anda tidak punya izin untuk menerbitkan atau mengarsipkan materi.";
    }
    return "Anda tidak punya izin untuk melakukan tindakan ini.";
  }

  if (code === "23505") {
    return "Kode alamat materi sudah dipakai. Gunakan kode lain.";
  }

  if (code === "23514") {
    if (/lessons_id_slug_check/i.test(message)) {
      return "Kode alamat materi hanya boleh huruf kecil, angka, dan tanda hubung (3–40 karakter).";
    }
    if (/lesson_versions_content_id_check/i.test(message)) {
      return "ID di dalam isi materi tidak sesuai dengan kode alamat materi.";
    }
    return "Data materi belum memenuhi syarat yang ditentukan.";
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

/**
 * Fetches all lessons (draft, published, archived) and all versions ordered by `sort_order`.
 */
export async function listAdminLessons(): Promise<ApiResult<AdminLessonSummary[]>> {
  const clientRes = getClientOrError();
  if (clientRes.error !== undefined) return { error: clientRes.error };
  const { supabase } = clientRes;

  try {
    const [lessonsRes, versionsRes] = await Promise.all([
      supabase
        .from("lessons")
        .select("id, sort_order, status, published_version_id, segments, updated_at")
        .order("sort_order", { ascending: true })
        .order("id", { ascending: true }),
      supabase
        .from("lesson_versions")
        .select("id, lesson_id, content, sources, checked_at, note, author_id, created_at")
        .order("created_at", { ascending: false }),
    ]);

    if (lessonsRes.error) {
      return { error: mapLessonApiError(lessonsRes.error, "Gagal memuat daftar materi.") };
    }
    if (versionsRes.error) {
      return { error: mapLessonApiError(versionsRes.error, "Gagal memuat versi materi.") };
    }

    const lessons = (lessonsRes.data ?? []) as LessonRow[];
    const versions = (versionsRes.data ?? []) as LessonVersionRow[];

    const versionsByLesson = new Map<string, LessonVersionRow[]>();
    for (const v of versions) {
      const bucket = versionsByLesson.get(v.lesson_id) ?? [];
      bucket.push(v);
      versionsByLesson.set(v.lesson_id, bucket);
    }

    const summaries: AdminLessonSummary[] = lessons.map((lesson) => {
      const lessonVersions = versionsByLesson.get(lesson.id) ?? [];
      const latestVersion = pickLatestVersion(lessonVersions);
      const publishedVersion = lesson.published_version_id
        ? lessonVersions.find((v) => v.id === lesson.published_version_id) ?? null
        : null;
      return {
        lesson,
        versions: lessonVersions,
        latestVersion,
        publishedVersion,
      };
    });

    return { data: summaries };
  } catch (err) {
    return { error: mapLessonApiError(err, "Gagal memuat daftar materi.") };
  }
}

/**
 * Fetches one lesson, all of its versions (newest first), and author display names from `profiles`.
 */
export async function getAdminLesson(lessonId: string): Promise<ApiResult<AdminLessonDetail>> {
  const clientRes = getClientOrError();
  if (clientRes.error !== undefined) return { error: clientRes.error };
  const { supabase } = clientRes;

  try {
    const [lessonRes, versionsRes] = await Promise.all([
      supabase
        .from("lessons")
        .select("id, sort_order, status, published_version_id, segments, updated_at")
        .eq("id", lessonId)
        .maybeSingle(),
      supabase
        .from("lesson_versions")
        .select("id, lesson_id, content, sources, checked_at, note, author_id, created_at")
        .eq("lesson_id", lessonId)
        .order("created_at", { ascending: false }),
    ]);

    if (lessonRes.error) {
      return { error: mapLessonApiError(lessonRes.error, "Gagal memuat materi.") };
    }
    if (!lessonRes.data) {
      return { error: "Materi tidak ditemukan." };
    }
    if (versionsRes.error) {
      return { error: mapLessonApiError(versionsRes.error, "Gagal memuat riwayat versi materi.") };
    }

    const lesson = lessonRes.data as LessonRow;
    const versions = (versionsRes.data ?? []) as LessonVersionRow[];
    const authorIds = Array.from(
      new Set(versions.map((v) => v.author_id).filter((id): id is string => typeof id === "string" && id.length > 0)),
    );

    const authorNamesById: Record<string, string> = {};
    if (authorIds.length > 0) {
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("id, owner_name")
        .in("id", authorIds);
      for (const p of (profilesData ?? []) as { id: string; owner_name: string | null }[]) {
        if (p.id && p.owner_name) {
          authorNamesById[p.id] = p.owner_name;
        }
      }
    }

    return {
      data: {
        lesson,
        versions,
        authorNamesById,
      },
    };
  } catch (err) {
    return { error: mapLessonApiError(err, "Gagal memuat materi.") };
  }
}

/**
 * Suggests the next sort_order for a new lesson (max existing + 1, or 1 if empty/unreachable).
 */
export async function getNextLessonSortOrder(): Promise<number> {
  const supabase = getBrowserSupabase();
  if (!supabase) return 1;
  try {
    const { data, error } = await supabase
      .from("lessons")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1);
    if (error || !data || data.length === 0) return 1;
    const top = (data[0] as { sort_order?: unknown }).sort_order;
    return typeof top === "number" && Number.isFinite(top) ? top + 1 : 1;
  } catch {
    return 1;
  }
}

export interface CreateLessonInput {
  id: string;
  sortOrder: number;
  segments: string[];
  content: Module;
  sources: string[];
  checkedAt: string | null;
  note: string;
}

/**
 * Inserts a new `lessons` row (allowed columns only) and its initial `lesson_versions` row.
 */
export async function createLessonWithVersion(
  input: CreateLessonInput,
): Promise<ApiResult<{ lesson: LessonRow; version: LessonVersionRow }>> {
  const slugError = validateLessonSlug(input.id);
  if (slugError) {
    return { error: slugError };
  }

  const clientRes = getClientOrError();
  if (clientRes.error !== undefined) return { error: clientRes.error };
  const { supabase } = clientRes;

  try {
    const { data: lessonData, error: lessonErr } = await supabase
      .from("lessons")
      .insert({
        id: input.id,
        sort_order: input.sortOrder,
        segments: input.segments,
      })
      .select("id, sort_order, status, published_version_id, segments, updated_at")
      .single();

    if (lessonErr || !lessonData) {
      return { error: mapLessonApiError(lessonErr, "Gagal membuat materi baru.") };
    }

    const contentWithId: Module = { ...input.content, id: input.id };
    const { data: versionData, error: versionErr } = await supabase
      .from("lesson_versions")
      .insert({
        lesson_id: input.id,
        content: contentWithId,
        sources: input.sources,
        checked_at: input.checkedAt || null,
        note: input.note.trim(),
      })
      .select("id, lesson_id, content, sources, checked_at, note, author_id, created_at")
      .single();

    if (versionErr || !versionData) {
      return { error: mapLessonApiError(versionErr, "Materi dibuat, tetapi gagal menyimpan versi awal.") };
    }

    return {
      data: {
        lesson: lessonData as LessonRow,
        version: versionData as LessonVersionRow,
      },
    };
  } catch (err) {
    return { error: mapLessonApiError(err, "Gagal membuat materi baru.") };
  }
}

export interface SaveLessonVersionInput {
  lessonId: string;
  content: Module;
  sources: string[];
  checkedAt: string | null;
  note: string;
}

/**
 * Appends a new `lesson_versions` row (never updates an existing version).
 */
export async function saveLessonVersion(input: SaveLessonVersionInput): Promise<ApiResult<LessonVersionRow>> {
  const clientRes = getClientOrError();
  if (clientRes.error !== undefined) return { error: clientRes.error };
  const { supabase } = clientRes;

  try {
    const contentWithId: Module = { ...input.content, id: input.lessonId };
    const { data, error } = await supabase
      .from("lesson_versions")
      .insert({
        lesson_id: input.lessonId,
        content: contentWithId,
        sources: input.sources,
        checked_at: input.checkedAt || null,
        note: input.note.trim(),
      })
      .select("id, lesson_id, content, sources, checked_at, note, author_id, created_at")
      .single();

    if (error || !data) {
      return { error: mapLessonApiError(error, "Gagal menyimpan draf versi baru.") };
    }

    return { data: data as LessonVersionRow };
  } catch (err) {
    return { error: mapLessonApiError(err, "Gagal menyimpan draf versi baru.") };
  }
}

/**
 * Updates `sort_order` and `segments` on `lessons` (the only columns granted for update).
 */
export async function updateLessonMeta(
  lessonId: string,
  meta: { sortOrder: number; segments: string[] },
): Promise<ApiResult<LessonRow>> {
  const clientRes = getClientOrError();
  if (clientRes.error !== undefined) return { error: clientRes.error };
  const { supabase } = clientRes;

  try {
    const { data, error } = await supabase
      .from("lessons")
      .update({
        sort_order: meta.sortOrder,
        segments: meta.segments,
      })
      .eq("id", lessonId)
      .select("id, sort_order, status, published_version_id, segments, updated_at")
      .single();

    if (error || !data) {
      return { error: mapLessonApiError(error, "Gagal menyimpan urutan dan jenis usaha materi.") };
    }

    return { data: data as LessonRow };
  } catch (err) {
    return { error: mapLessonApiError(err, "Gagal menyimpan urutan dan jenis usaha materi.") };
  }
}

/**
 * Publishes (or rolls back to) a specific saved version via `publish_lesson` RPC.
 */
export async function publishLesson(lessonId: string, versionId: string): Promise<ApiResult<LessonRow>> {
  const clientRes = getClientOrError();
  if (clientRes.error !== undefined) return { error: clientRes.error };
  const { supabase } = clientRes;

  try {
    const { data, error } = await supabase.rpc("publish_lesson", {
      p_lesson_id: lessonId,
      p_version_id: versionId,
    });

    if (error || !data) {
      return { error: mapLessonApiError(error, "Gagal menerbitkan materi.") };
    }

    const row = (Array.isArray(data) ? data[0] : data) as LessonRow | undefined;
    if (!row) {
      return { error: "Gagal menerbitkan materi." };
    }

    return { data: row };
  } catch (err) {
    return { error: mapLessonApiError(err, "Gagal menerbitkan materi.") };
  }
}

/**
 * Archives a lesson via `archive_lesson` RPC so owners stop seeing it.
 */
export async function archiveLesson(lessonId: string): Promise<ApiResult<LessonRow>> {
  const clientRes = getClientOrError();
  if (clientRes.error !== undefined) return { error: clientRes.error };
  const { supabase } = clientRes;

  try {
    const { data, error } = await supabase.rpc("archive_lesson", {
      p_lesson_id: lessonId,
    });

    if (error || !data) {
      return { error: mapLessonApiError(error, "Gagal mengarsipkan materi.") };
    }

    const row = (Array.isArray(data) ? data[0] : data) as LessonRow | undefined;
    if (!row) {
      return { error: "Gagal mengarsipkan materi." };
    }

    return { data: row };
  } catch (err) {
    return { error: mapLessonApiError(err, "Gagal mengarsipkan materi.") };
  }
}
