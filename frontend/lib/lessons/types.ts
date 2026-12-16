import type { Module } from "@/features/education/types";

export type LessonStatus = "draft" | "published" | "archived";

/**
 * Row shape for `public.lessons`.
 */
export interface LessonRow {
  id: string;
  sort_order: number;
  status: LessonStatus;
  published_version_id: string | null;
  segments: string[];
  updated_at: string;
}

/**
 * Row shape for `public.lesson_versions`.
 */
export interface LessonVersionRow {
  id: string;
  lesson_id: string;
  content: unknown;
  sources: string[];
  checked_at: string | null;
  note: string | null;
  author_id: string | null;
  created_at: string;
}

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
