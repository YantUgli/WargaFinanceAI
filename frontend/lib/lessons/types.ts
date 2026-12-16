import type { Module } from "@/features/education/types";

/**
 * Row contract for the Supabase `published_lessons` view (spec §4).
 */
export interface PublishedLessonRow {
  id: string;
  sort_order: number;
  segments: string[];
  version_id: string;
  content: unknown;
  sources: string[];
  checked_at: string | null;
  updated_at: string;
}

export type LessonsSource = "server" | "cache" | "bundled";

export interface LessonsState {
  modules: Module[];
  segmentsById: Record<string, string[]>;
  source: LessonsSource;
  fetchedAt: string | null;
}
