import { moduleProblems } from "@/lib/lessons/parseModule";
import type { LessonRow, LessonVersionRow } from "@/lib/lessons/types";
import { localISODate } from "@/lib/period";

export const LESSON_SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const DAY_MS = 86_400_000;
const REVIEW_MAX_AGE_DAYS = 180;

export type LessonBadge =
  | "Draf"
  | "Terbit"
  | "Diarsipkan"
  | "Ada perubahan belum terbit"
  | "Perlu dicek"
  | "Belum ada sumber";

export interface ChecklistItem {
  key: "content" | "sources" | "checkedAt" | "language";
  label: string;
  ok: boolean;
}

export interface PublishChecklistInput {
  content: unknown;
  sources: readonly string[];
  checkedAt: string | null;
  languageConfirmed: boolean;
  today?: string;
}

export interface PublishChecklistResult {
  items: ChecklistItem[];
  canPublish: boolean;
}

/**
 * Validates a lesson slug against `^[a-z0-9]+(-[a-z0-9]+)*$` (3-40 chars).
 * Returns `null` when valid or a plain Indonesian error message.
 */
export function validateLessonSlug(slug: string): string | null {
  if (!slug) {
    return "Kode alamat materi wajib diisi.";
  }
  if (slug.length < 3 || slug.length > 40) {
    return "Kode alamat materi harus 3 sampai 40 karakter.";
  }
  if (!LESSON_SLUG_RE.test(slug)) {
    return "Kode alamat materi hanya boleh huruf kecil, angka, dan tanda hubung (contoh: modal-dagang).";
  }
  return null;
}

/**
 * Parses a "YYYY-MM-DD" calendar date into UTC midnight ms, rejecting rollovers such as Feb 30.
 */
export function parseCalendarISODate(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = Date.UTC(year, month - 1, day);
  const check = new Date(utc);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return utc;
}

/**
 * True when `checkedAt` is null, invalid, or strictly more than 180 days before `today`.
 */
export function needsReview(checkedAt: string | null, today: string): boolean {
  if (!checkedAt) return true;
  const checkedMs = parseCalendarISODate(checkedAt);
  const todayMs = parseCalendarISODate(today);
  if (checkedMs === null || todayMs === null) return true;
  const diffDays = (todayMs - checkedMs) / DAY_MS;
  return diffDays > REVIEW_MAX_AGE_DAYS;
}

/**
 * Checks whether a single source string is a well-formed `http:` or `https:` URL.
 */
export function isHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  try {
    const url = new URL(trimmed);
    return (url.protocol === "http:" || url.protocol === "https:") && url.hostname.length > 0;
  } catch {
    return false;
  }
}

/**
 * Splits multiline source input into trimmed non-empty lines.
 */
export function parseSourceLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/**
 * Validates that YouTube ID and title are either both filled or both empty.
 */
export function youtubePairProblem(youtubeId?: string, youtubeTitle?: string): string | null {
  const hasId = Boolean(youtubeId && youtubeId.trim().length > 0);
  const hasTitle = Boolean(youtubeTitle && youtubeTitle.trim().length > 0);
  if (hasId !== hasTitle) {
    return "Kode dan judul video YouTube harus diisi keduanya atau dikosongkan semua.";
  }
  return null;
}

/**
 * Evaluates the 4-item publish checklist for a lesson version.
 */
export function publishChecklist({
  content,
  sources,
  checkedAt,
  languageConfirmed,
  today = localISODate(),
}: PublishChecklistInput): PublishChecklistResult {
  const contentOk = moduleProblems(content).length === 0;
  const normalizedSources = Array.isArray(sources) ? sources : [];
  const sourcesOk = normalizedSources.length > 0 && normalizedSources.every((s) => isHttpUrl(s));

  const checkedMs = checkedAt ? parseCalendarISODate(checkedAt) : null;
  const todayMs = parseCalendarISODate(today);
  const checkedAtOk = checkedMs !== null && todayMs !== null && checkedMs <= todayMs;

  const items: ChecklistItem[] = [
    {
      key: "content",
      label: "Isi materi lengkap dan sesuai aturan",
      ok: contentOk,
    },
    {
      key: "sources",
      label: "Minimal 1 sumber rujukan (tautan http/https)",
      ok: sourcesOk,
    },
    {
      key: "checkedAt",
      label: "Tanggal cek fakta sudah diisi (tidak di masa depan)",
      ok: checkedAtOk,
    },
    {
      key: "language",
      label: "Bahasa sudah dibaca ulang: tanpa istilah akuntan, kalimat pendek",
      ok: Boolean(languageConfirmed),
    },
  ];

  return {
    items,
    canPublish: items.every((item) => item.ok),
  };
}

/**
 * Picks the newest version by `created_at` timestamp (preserving input order on ties).
 */
export function pickLatestVersion<T extends Pick<LessonVersionRow, "created_at">>(
  versions: readonly T[],
): T | null {
  if (versions.length === 0) return null;
  let latest = versions[0];
  let latestMs = Date.parse(latest.created_at);
  for (let i = 1; i < versions.length; i++) {
    const candidate = versions[i];
    const candidateMs = Date.parse(candidate.created_at);
    if (Number.isFinite(candidateMs) && (!Number.isFinite(latestMs) || candidateMs > latestMs)) {
      latest = candidate;
      latestMs = candidateMs;
    }
  }
  return latest;
}

/**
 * Computes the admin status and quality badges for one lesson.
 */
export function lessonBadges(
  lesson: Pick<LessonRow, "status" | "published_version_id">,
  versions: readonly Pick<LessonVersionRow, "id" | "sources" | "checked_at" | "created_at">[],
  today: string,
): LessonBadge[] {
  const badges: LessonBadge[] = [];

  if (lesson.status === "published") {
    badges.push("Terbit");
  } else if (lesson.status === "archived") {
    badges.push("Diarsipkan");
  } else {
    badges.push("Draf");
  }

  const latestVersion = pickLatestVersion(versions);
  const publishedVersion = lesson.published_version_id
    ? versions.find((v) => v.id === lesson.published_version_id) ?? null
    : null;

  if (lesson.published_version_id && latestVersion && latestVersion.id !== lesson.published_version_id) {
    badges.push("Ada perubahan belum terbit");
  }

  const targetVersion = publishedVersion ?? latestVersion;
  if (!targetVersion || needsReview(targetVersion.checked_at, today)) {
    badges.push("Perlu dicek");
  }

  const hasSources =
    Boolean(targetVersion) &&
    Array.isArray(targetVersion!.sources) &&
    targetVersion!.sources.some((s) => typeof s === "string" && s.trim().length > 0);
  if (!hasSources) {
    badges.push("Belum ada sumber");
  }

  return badges;
}

/**
 * Extracts the title from a version's `content` JSON, falling back to `fallbackId`.
 */
export function versionTitle(version: Pick<LessonVersionRow, "content"> | null | undefined, fallbackId: string): string {
  if (!version || typeof version.content !== "object" || version.content === null) {
    return fallbackId;
  }
  const rawTitle = (version.content as Record<string, unknown>).title;
  return typeof rawTitle === "string" && rawTitle.trim().length > 0 ? rawTitle.trim() : fallbackId;
}
