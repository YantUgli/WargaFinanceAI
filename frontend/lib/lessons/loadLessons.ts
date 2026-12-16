import type { Module } from "@/features/education/types";
import type { KeyValueStorage } from "@/lib/userStorage";
import { parseModule } from "./parseModule";
import type { LessonsState, PublishedLessonRow } from "./types";

export const LESSONS_CACHE_KEY = "wargafinance_lessons_cache";
const CACHE_VERSION = 1;

interface LessonsCachePayload {
  version: number;
  fetchedAt: string | null;
  modules: unknown[];
  segmentsById?: Record<string, unknown>;
}

export interface LoadLessonsDeps {
  fetchPublished?: (() => Promise<PublishedLessonRow[]>) | null;
  storage?: Pick<KeyValueStorage, "getItem" | "setItem"> | null;
  bundled: Module[];
  now?: () => Date;
}

function normalizeSegments(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
}

function sortOrderKey(row: PublishedLessonRow): number {
  return typeof row.sort_order === "number" && Number.isFinite(row.sort_order)
    ? row.sort_order
    : Number.MAX_SAFE_INTEGER;
}

/**
 * Reads and re-validates cached lessons from storage.
 * Ignores missing, corrupt, wrong-version, or empty caches.
 */
export function readCachedLessons(storage?: Pick<KeyValueStorage, "getItem"> | null): LessonsState | null {
  if (!storage) return null;

  let raw: string | null = null;
  try {
    raw = storage.getItem(LESSONS_CACHE_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return null;
  }

  const payload = parsed as Partial<LessonsCachePayload>;
  if (payload.version !== CACHE_VERSION || !Array.isArray(payload.modules)) {
    return null;
  }

  const modules: Module[] = [];
  const segmentsById: Record<string, string[]> = {};
  const rawSegmentsMap =
    payload.segmentsById && typeof payload.segmentsById === "object" && !Array.isArray(payload.segmentsById)
      ? payload.segmentsById
      : {};

  for (const item of payload.modules) {
    const mod = parseModule(item);
    if (!mod) continue;
    modules.push(mod);
    segmentsById[mod.id] = normalizeSegments(rawSegmentsMap[mod.id]);
  }

  if (modules.length === 0) {
    return null;
  }

  return {
    modules,
    segmentsById,
    source: "cache",
    fetchedAt: typeof payload.fetchedAt === "string" ? payload.fetchedAt : null,
  };
}

function writeCachedLessons(
  storage: Pick<KeyValueStorage, "setItem"> | null | undefined,
  state: Pick<LessonsState, "modules" | "segmentsById" | "fetchedAt">,
) {
  if (!storage) return;
  try {
    const payload: LessonsCachePayload = {
      version: CACHE_VERSION,
      fetchedAt: state.fetchedAt,
      modules: state.modules,
      segmentsById: state.segmentsById,
    };
    storage.setItem(LESSONS_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

/**
 * Loads lessons in order: Supabase `published_lessons` -> local cache -> bundled modules.
 */
export async function loadLessons({
  fetchPublished,
  storage,
  bundled,
  now = () => new Date(),
}: LoadLessonsDeps): Promise<LessonsState> {
  if (fetchPublished) {
    try {
      const rows = await fetchPublished();
      if (Array.isArray(rows)) {
        const sorted = [...rows].sort((a, b) => sortOrderKey(a) - sortOrderKey(b));
        const modules: Module[] = [];
        const segmentsById: Record<string, string[]> = {};
        const seen = new Set<string>();

        for (const row of sorted) {
          if (!row || typeof row !== "object" || typeof row.id !== "string") continue;
          const mod = parseModule(row.content);
          if (!mod || mod.id !== row.id || seen.has(mod.id)) continue;
          seen.add(mod.id);
          modules.push(mod);
          segmentsById[mod.id] = normalizeSegments(row.segments);
        }

        if (modules.length > 0) {
          const fetchedAt = now().toISOString();
          writeCachedLessons(storage, { modules, segmentsById, fetchedAt });
          return {
            modules,
            segmentsById,
            source: "server",
            fetchedAt,
          };
        }
      }
    } catch {
      // Fall back to cache or bundled modules
    }
  }

  const cached = readCachedLessons(storage);
  if (cached) {
    return cached;
  }

  return {
    modules: bundled,
    segmentsById: {},
    source: "bundled",
    fetchedAt: null,
  };
}
