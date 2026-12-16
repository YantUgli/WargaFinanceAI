import { describe, expect, it, vi } from "vitest";
import { BUNDLED_MODULES } from "./bundled";
import { LESSONS_CACHE_KEY, loadLessons, readCachedLessons } from "./loadLessons";
import type { PublishedLessonRow } from "./types";
import type { Module } from "@/features/education/types";

function makeMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    dump: () => Object.fromEntries(map.entries()),
  };
}

function makeRow(mod: Module, sortOrder: number, segments: string[] = []): PublishedLessonRow {
  return {
    id: mod.id,
    sort_order: sortOrder,
    segments,
    version_id: `ver-${mod.id}`,
    content: mod,
    sources: ["https://oss.go.id"],
    checked_at: "2026-12-15",
    updated_at: "2026-12-16T00:00:00.000Z",
  };
}

const FIXED_DATE = new Date("2026-12-16T10:00:00.000Z");

describe("loadLessons", () => {
  it("loads from server, sorts by sort_order, and writes cache", async () => {
    const storage = makeMemoryStorage();
    const modA = { ...structuredClone(BUNDLED_MODULES[0]), title: "Materi A (Server)" };
    const modB = { ...structuredClone(BUNDLED_MODULES[1]), title: "Materi B (Server)" };

    const result = await loadLessons({
      fetchPublished: async () => [
        makeRow(modB, 2, ["Makanan & Minuman (Kuliner)"]),
        makeRow(modA, 1, []),
      ],
      storage,
      bundled: BUNDLED_MODULES,
      now: () => FIXED_DATE,
    });

    expect(result.source).toBe("server");
    expect(result.fetchedAt).toBe(FIXED_DATE.toISOString());
    expect(result.modules.map((m) => m.id)).toEqual([modA.id, modB.id]);
    expect(result.segmentsById).toEqual({
      [modA.id]: [],
      [modB.id]: ["Makanan & Minuman (Kuliner)"],
    });

    const cachedRaw = storage.getItem(LESSONS_CACHE_KEY);
    expect(cachedRaw).not.toBeNull();
    const cachedJson = JSON.parse(cachedRaw!);
    expect(cachedJson).toEqual({
      version: 1,
      fetchedAt: FIXED_DATE.toISOString(),
      modules: [modA, modB],
      segmentsById: {
        [modA.id]: [],
        [modB.id]: ["Makanan & Minuman (Kuliner)"],
      },
    });
  });

  it("drops invalid rows and rows where content.id !== row.id", async () => {
    const storage = makeMemoryStorage();
    const valid = structuredClone(BUNDLED_MODULES[0]);
    const mismatched = { ...structuredClone(BUNDLED_MODULES[1]), id: "other-id" };

    const result = await loadLessons({
      fetchPublished: async () => [
        { ...makeRow(valid, 1), content: { broken: true } },
        {
          ...makeRow(BUNDLED_MODULES[1], 2),
          content: mismatched,
        },
        makeRow(valid, 3, ["Warung Kelontong"]),
      ],
      storage,
      bundled: BUNDLED_MODULES,
      now: () => FIXED_DATE,
    });

    expect(result.source).toBe("server");
    expect(result.modules).toEqual([valid]);
    expect(result.segmentsById).toEqual({ [valid.id]: ["Warung Kelontong"] });
  });

  it("falls back to cache when server throws", async () => {
    const cachedMod = { ...structuredClone(BUNDLED_MODULES[0]), title: "Dari Cache" };
    const storage = makeMemoryStorage({
      [LESSONS_CACHE_KEY]: JSON.stringify({
        version: 1,
        fetchedAt: "2026-12-15T12:00:00.000Z",
        modules: [cachedMod],
        segmentsById: { [cachedMod.id]: ["Jasa"] },
      }),
    });

    const result = await loadLessons({
      fetchPublished: async () => {
        throw new Error("Network down");
      },
      storage,
      bundled: BUNDLED_MODULES,
      now: () => FIXED_DATE,
    });

    expect(result.source).toBe("cache");
    expect(result.fetchedAt).toBe("2026-12-15T12:00:00.000Z");
    expect(result.modules).toEqual([cachedMod]);
    expect(result.segmentsById).toEqual({ [cachedMod.id]: ["Jasa"] });
  });

  it("falls back to cache (and does not overwrite it) when server returns zero valid rows", async () => {
    const cachedMod = { ...structuredClone(BUNDLED_MODULES[0]), title: "Tetap Cache" };
    const initialCache = JSON.stringify({
      version: 1,
      fetchedAt: "2026-12-15T12:00:00.000Z",
      modules: [cachedMod],
      segmentsById: {},
    });
    const storage = makeMemoryStorage({ [LESSONS_CACHE_KEY]: initialCache });

    const result = await loadLessons({
      fetchPublished: async () => [
        { ...makeRow(BUNDLED_MODULES[0], 1), content: { id: "bad" } },
      ],
      storage,
      bundled: BUNDLED_MODULES,
      now: () => FIXED_DATE,
    });

    expect(result.source).toBe("cache");
    expect(result.modules).toEqual([cachedMod]);
    expect(storage.getItem(LESSONS_CACHE_KEY)).toBe(initialCache);
  });

  it("falls back to bundled when server returns empty array and there is no cache", async () => {
    const storage = makeMemoryStorage();

    const result = await loadLessons({
      fetchPublished: async () => [],
      storage,
      bundled: BUNDLED_MODULES,
      now: () => FIXED_DATE,
    });

    expect(result.source).toBe("bundled");
    expect(result.fetchedAt).toBeNull();
    expect(result.modules).toBe(BUNDLED_MODULES);
    expect(result.segmentsById).toEqual({});
  });

  it("falls back to bundled when server throws and there is no cache", async () => {
    const storage = makeMemoryStorage();

    const result = await loadLessons({
      fetchPublished: async () => {
        throw new Error("timeout");
      },
      storage,
      bundled: BUNDLED_MODULES,
    });

    expect(result.source).toBe("bundled");
    expect(result.fetchedAt).toBeNull();
    expect(result.modules).toBe(BUNDLED_MODULES);
  });

  it("uses cache then bundled when fetchPublished is null (no Supabase config)", async () => {
    const emptyStorage = makeMemoryStorage();
    const resBundled = await loadLessons({
      fetchPublished: null,
      storage: emptyStorage,
      bundled: BUNDLED_MODULES,
    });
    expect(resBundled.source).toBe("bundled");
    expect(resBundled.modules).toBe(BUNDLED_MODULES);

    const cachedMod = structuredClone(BUNDLED_MODULES[2]);
    const cacheStorage = makeMemoryStorage({
      [LESSONS_CACHE_KEY]: JSON.stringify({
        version: 1,
        fetchedAt: "2026-12-15T08:00:00.000Z",
        modules: [cachedMod],
        segmentsById: {},
      }),
    });
    const resCache = await loadLessons({
      fetchPublished: null,
      storage: cacheStorage,
      bundled: BUNDLED_MODULES,
    });
    expect(resCache.source).toBe("cache");
    expect(resCache.modules).toEqual([cachedMod]);
  });

  it("ignores corrupt JSON, wrong cache version, or all-invalid cached modules", async () => {
    const corrupt = makeMemoryStorage({ [LESSONS_CACHE_KEY]: "{not valid json" });
    expect(readCachedLessons(corrupt)).toBeNull();

    const wrongVersion = makeMemoryStorage({
      [LESSONS_CACHE_KEY]: JSON.stringify({
        version: 2,
        fetchedAt: "2026-12-15T08:00:00.000Z",
        modules: BUNDLED_MODULES,
      }),
    });
    expect(readCachedLessons(wrongVersion)).toBeNull();

    const invalidModules = makeMemoryStorage({
      [LESSONS_CACHE_KEY]: JSON.stringify({
        version: 1,
        fetchedAt: "2026-12-15T08:00:00.000Z",
        modules: [{ id: "broken" }],
      }),
    });
    expect(readCachedLessons(invalidModules)).toBeNull();

    const fallback = await loadLessons({
      fetchPublished: vi.fn().mockRejectedValue(new Error("offline")),
      storage: wrongVersion,
      bundled: BUNDLED_MODULES,
    });
    expect(fallback.source).toBe("bundled");
    expect(fallback.modules).toBe(BUNDLED_MODULES);
  });

  it("drops invalid modules from a partially corrupt cache and keeps valid ones", () => {
    const valid = structuredClone(BUNDLED_MODULES[0]);
    const storage = makeMemoryStorage({
      [LESSONS_CACHE_KEY]: JSON.stringify({
        version: 1,
        fetchedAt: "2026-12-15T08:00:00.000Z",
        modules: [{ id: "broken" }, valid],
        segmentsById: { [valid.id]: ["Kuliner"] },
      }),
    });

    const cached = readCachedLessons(storage);
    expect(cached).toEqual({
      modules: [valid],
      segmentsById: { [valid.id]: ["Kuliner"] },
      source: "cache",
      fetchedAt: "2026-12-15T08:00:00.000Z",
    });
  });
});
