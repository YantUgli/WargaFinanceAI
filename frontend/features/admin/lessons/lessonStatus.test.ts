import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { BUNDLED_MODULES } from "@/lib/lessons/bundled";
import { BUSINESS_SEGMENTS } from "@/lib/lessons/segments";
import type { LessonRow, LessonVersionRow } from "@/lib/lessons/types";
import {
  isHttpUrl,
  lessonBadges,
  needsReview,
  parseSourceLines,
  publishChecklist,
  validateLessonSlug,
  youtubePairProblem,
} from "./lessonStatus";

function makeLesson(overrides: Partial<LessonRow> = {}): LessonRow {
  return {
    id: "lit-dasar",
    sort_order: 1,
    status: "published",
    published_version_id: "v1",
    segments: [],
    updated_at: "2026-12-16T00:00:00Z",
    ...overrides,
  };
}

function makeVersion(overrides: Partial<LessonVersionRow> = {}): LessonVersionRow {
  return {
    id: "v1",
    lesson_id: "lit-dasar",
    content: structuredClone(BUNDLED_MODULES[0]),
    sources: ["https://oss.go.id"],
    checked_at: "2026-12-15",
    note: "Versi awal",
    author_id: "admin-1",
    created_at: "2026-12-15T10:00:00Z",
    ...overrides,
  };
}

describe("needsReview", () => {
  it("returns true when checkedAt is null, empty, or invalid", () => {
    expect(needsReview(null, "2026-12-16")).toBe(true);
    expect(needsReview("", "2026-12-16")).toBe(true);
    expect(needsReview("2026-02-30", "2026-12-16")).toBe(true);
    expect(needsReview("not-a-date", "2026-12-16")).toBe(true);
  });

  it("returns false up to and including 180 days before today, and true at 181+ days", () => {
    // 2026-12-16 minus 180 days = 2026-06-19; minus 181 days = 2026-06-18
    expect(needsReview("2026-12-16", "2026-12-16")).toBe(false);
    expect(needsReview("2026-12-15", "2026-12-16")).toBe(false);
    expect(needsReview("2026-06-19", "2026-12-16")).toBe(false);
    expect(needsReview("2026-06-18", "2026-12-16")).toBe(true);
    expect(needsReview("2026-01-01", "2026-12-16")).toBe(true);
  });

  it("returns false for future dates (handled separately by publishChecklist)", () => {
    expect(needsReview("2026-12-17", "2026-12-16")).toBe(false);
  });
});

describe("publishChecklist", () => {
  const validContent = structuredClone(BUNDLED_MODULES[0]);

  it("sets canPublish true when all four checks pass", () => {
    const res = publishChecklist({
      content: validContent,
      sources: ["https://oss.go.id", "http://bpjph.halal.go.id/sehati"],
      checkedAt: "2026-12-16",
      languageConfirmed: true,
      today: "2026-12-16",
    });

    expect(res.canPublish).toBe(true);
    expect(res.items).toHaveLength(4);
    expect(res.items.every((item) => item.ok)).toBe(true);
    expect(res.items.find((i) => i.key === "language")?.label).toBe(
      "Bahasa sudah dibaca ulang: tanpa istilah akuntan, kalimat pendek",
    );
  });

  it("blocks publishing when content has moduleProblems", () => {
    const broken = { ...structuredClone(validContent), title: "  " };
    const res = publishChecklist({
      content: broken,
      sources: ["https://oss.go.id"],
      checkedAt: "2026-12-15",
      languageConfirmed: true,
      today: "2026-12-16",
    });

    expect(res.canPublish).toBe(false);
    expect(res.items.find((i) => i.key === "content")?.ok).toBe(false);
  });

  it("blocks publishing when sources are empty or contain non-http(s) URLs", () => {
    for (const badSources of [[], [""], ["oss.go.id"], ["ftp://example.com"], ["https://oss.go.id", "nota"]]) {
      const res = publishChecklist({
        content: validContent,
        sources: badSources,
        checkedAt: "2026-12-15",
        languageConfirmed: true,
        today: "2026-12-16",
      });
      expect(res.canPublish).toBe(false);
      expect(res.items.find((i) => i.key === "sources")?.ok).toBe(false);
    }
  });

  it("blocks publishing when checkedAt is missing, invalid, or in the future", () => {
    for (const badDate of [null, "", "2026-02-30", "2026-12-17"]) {
      const res = publishChecklist({
        content: validContent,
        sources: ["https://oss.go.id"],
        checkedAt: badDate,
        languageConfirmed: true,
        today: "2026-12-16",
      });
      expect(res.canPublish).toBe(false);
      expect(res.items.find((i) => i.key === "checkedAt")?.ok).toBe(false);
    }
  });

  it("blocks publishing until languageConfirmed checkbox is checked", () => {
    const res = publishChecklist({
      content: validContent,
      sources: ["https://oss.go.id"],
      checkedAt: "2026-12-15",
      languageConfirmed: false,
      today: "2026-12-16",
    });

    expect(res.canPublish).toBe(false);
    expect(res.items.find((i) => i.key === "language")?.ok).toBe(false);
  });
});

describe("lessonBadges", () => {
  it("labels a fresh published lesson with sources only as Terbit", () => {
    const badges = lessonBadges(
      makeLesson({ status: "published", published_version_id: "v1" }),
      [makeVersion({ id: "v1", sources: ["https://oss.go.id"], checked_at: "2026-12-15" })],
      "2026-12-16",
    );
    expect(badges).toEqual(["Terbit"]);
  });

  it("labels seeded lessons without sources as Belum ada sumber", () => {
    const badges = lessonBadges(
      makeLesson({ status: "published", published_version_id: "v1" }),
      [makeVersion({ id: "v1", sources: [], checked_at: "2026-12-15" })],
      "2026-12-16",
    );
    expect(badges).toEqual(["Terbit", "Belum ada sumber"]);
  });

  it("adds Perlu dicek when published version check date is > 180 days old", () => {
    const badges = lessonBadges(
      makeLesson({ status: "published", published_version_id: "v1" }),
      [makeVersion({ id: "v1", sources: ["https://oss.go.id"], checked_at: "2026-06-18" })],
      "2026-12-16",
    );
    expect(badges).toEqual(["Terbit", "Perlu dicek"]);
  });

  it("adds Ada perubahan belum terbit when latest version differs from published version", () => {
    const v1 = makeVersion({
      id: "v1",
      sources: [],
      checked_at: "2026-12-15",
      created_at: "2026-12-15T10:00:00Z",
    });
    const v2 = makeVersion({
      id: "v2",
      sources: ["https://oss.go.id"],
      checked_at: "2026-12-16",
      created_at: "2026-12-16T10:00:00Z",
    });
    // Pass oldest first to verify latest is picked by created_at regardless of order
    const badges = lessonBadges(
      makeLesson({ status: "published", published_version_id: "v1" }),
      [v1, v2],
      "2026-12-16",
    );
    // Still evaluates sources/checked_at on the currently published version (v1)
    expect(badges).toEqual(["Terbit", "Ada perubahan belum terbit", "Belum ada sumber"]);
  });

  it("labels draft without sources/date as Draf, Perlu dicek, Belum ada sumber (never Ada perubahan belum terbit)", () => {
    const badges = lessonBadges(
      makeLesson({ status: "draft", published_version_id: null }),
      [makeVersion({ id: "v1", sources: [], checked_at: null })],
      "2026-12-16",
    );
    expect(badges).toEqual(["Draf", "Perlu dicek", "Belum ada sumber"]);
  });

  it("labels archived lessons as Diarsipkan", () => {
    const badges = lessonBadges(
      makeLesson({ status: "archived", published_version_id: "v1" }),
      [makeVersion({ id: "v1", sources: ["https://oss.go.id"], checked_at: "2026-12-15" })],
      "2026-12-16",
    );
    expect(badges).toEqual(["Diarsipkan"]);
  });
});

describe("slug, url, youtube, and segments helpers", () => {
  it("validates slugs against DB constraint", () => {
    expect(validateLessonSlug("lit-dasar")).toBeNull();
    expect(validateLessonSlug("e2e-1734350000")).toBeNull();
    expect(validateLessonSlug("ab")).not.toBeNull();
    expect(validateLessonSlug("a".repeat(41))).not.toBeNull();
    expect(validateLessonSlug("HurufBesar")).not.toBeNull();
    expect(validateLessonSlug("-awal-strip")).not.toBeNull();
    expect(validateLessonSlug("dua--strip")).not.toBeNull();
  });

  it("validates http(s) URLs and multiline sources", () => {
    expect(isHttpUrl("https://oss.go.id")).toBe(true);
    expect(isHttpUrl("http://example.com/path?a=1")).toBe(true);
    expect(isHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isHttpUrl("oss.go.id")).toBe(false);
    expect(isHttpUrl("https://a.com https://b.com")).toBe(false);
    expect(parseSourceLines("  https://a.com  \n\n  https://b.com\r\n")).toEqual([
      "https://a.com",
      "https://b.com",
    ]);
  });

  it("requires youtubeId and youtubeTitle both or neither", () => {
    expect(youtubePairProblem("", "")).toBeNull();
    expect(youtubePairProblem("7yW_GD-RoZY", "Video Judul")).toBeNull();
    expect(youtubePairProblem("7yW_GD-RoZY", "")).not.toBeNull();
    expect(youtubePairProblem("", "Video Judul")).not.toBeNull();
  });

  it("keeps BUSINESS_SEGMENTS synced with register/page.tsx options", () => {
    const registerSource = readFileSync(
      path.resolve(__dirname, "../../../app/register/page.tsx"),
      "utf8",
    );
    for (const seg of BUSINESS_SEGMENTS) {
      expect(registerSource).toContain(`value="${seg}"`);
    }
    expect(BUSINESS_SEGMENTS).toHaveLength(4);
  });
});
