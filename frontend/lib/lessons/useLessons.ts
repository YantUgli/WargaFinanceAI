"use client";

import { useEffect, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { BUNDLED_MODULES } from "./bundled";
import { loadLessons, readCachedLessons } from "./loadLessons";
import type { LessonsState, PublishedLessonRow } from "./types";

const INITIAL_STATE: LessonsState = {
  modules: BUNDLED_MODULES,
  segmentsById: {},
  source: "bundled",
  fetchedAt: null,
};

let pageLoadPromise: Promise<LessonsState> | null = null;
let resolvedState: LessonsState | null = null;

async function fetchPublishedFromSupabase(): Promise<PublishedLessonRow[]> {
  const supabase = getBrowserSupabase();
  if (!supabase) {
    throw new Error("Supabase not configured");
  }

  const { data, error } = await supabase
    .from("published_lessons")
    .select("id, sort_order, segments, version_id, content, sources, checked_at, updated_at");

  if (error) {
    throw error;
  }

  return (data ?? []) as PublishedLessonRow[];
}

function getSharedLessonsPromise(): Promise<LessonsState> {
  if (!pageLoadPromise) {
    pageLoadPromise = loadLessons({
      fetchPublished: fetchPublishedFromSupabase,
      storage: typeof window !== "undefined" ? window.localStorage : null,
      bundled: BUNDLED_MODULES,
    }).then((result) => {
      resolvedState = result;
      return result;
    });
  }
  return pageLoadPromise;
}

/**
 * Loads published lessons for Belajar and the landing page.
 * Starts with bundled modules to keep SSR and first client render identical,
 * then upgrades from local cache and (when configured) Supabase once per page load.
 */
export function useLessons(): LessonsState {
  const [state, setState] = useState<LessonsState>(INITIAL_STATE);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let cancelled = false;

    if (resolvedState) {
      setState(resolvedState);
      return;
    }

    const cached = readCachedLessons(window.localStorage);
    if (cached) {
      setState(cached);
    }

    if (!isSupabaseConfigured()) {
      return;
    }

    getSharedLessonsPromise().then((result) => {
      if (!cancelled) {
        setState(result);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
