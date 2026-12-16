import { describe, expect, it } from "vitest";
import { BUNDLED_MODULES } from "@/lib/lessons/bundled";
import type { LessonVersionRow } from "@/lib/lessons/types";
import {
  createEmptyLessonForm,
  formStateFromVersion,
  moduleFromFormState,
  validateLessonForm,
  versionSnapshotKey,
} from "./lessonForm";

describe("lessonForm helpers", () => {
  it("preserves \\n line breaks in subMateris.body on round-trip", () => {
    const version: LessonVersionRow = {
      id: "v1",
      lesson_id: "lit-dasar",
      content: BUNDLED_MODULES[0],
      sources: ["https://oss.go.id"],
      checked_at: "2026-12-15",
      note: "Awal",
      author_id: null,
      created_at: "2026-12-15T00:00:00Z",
    };

    const form = formStateFromVersion("lit-dasar", version);
    expect(form.subMateris[0].body).toContain("\n\n");
    expect(form.note).toBe("");

    const rebuilt = moduleFromFormState(form);
    expect(rebuilt).toEqual(BUNDLED_MODULES[0]);
  });

  it("omits youtube fields when both are empty and flags error when only one is filled", () => {
    const base = formStateFromVersion("harga-jual", {
      id: "v1",
      lesson_id: "harga-jual",
      content: BUNDLED_MODULES[1],
      sources: [],
      checked_at: "2026-12-15",
      note: "Awal",
      author_id: null,
      created_at: "2026-12-15T00:00:00Z",
    });

    const modEmptyYt = moduleFromFormState(base);
    expect(modEmptyYt.youtubeId).toBeUndefined();
    expect(modEmptyYt.youtubeTitle).toBeUndefined();

    const onlyId = { ...base, youtubeId: "7yW_GD-RoZY", note: "Tambah video" };
    const errs = validateLessonForm(onlyId, { sortOrder: "2", segments: [] }, { isNew: false });
    expect(errs.youtubePair).toBeDefined();
    expect(errs.youtubeTitle).toBeDefined();
  });

  it("maps moduleProblems inline to each corresponding form field", () => {
    const form = createEmptyLessonForm("bad");
    const errs = validateLessonForm(form, { sortOrder: "abc", segments: [] }, { isNew: true });

    expect(errs.slug).toBeUndefined();
    expect(errs.sortOrder).toBeDefined();
    expect(errs.title).toBe("Judul materi wajib diisi.");
    expect(errs.badgeName).toBe("Nama lencana wajib diisi.");
    expect(errs.subMateris[0]?.title).toBe("Judul bagian materi ke-1 wajib diisi.");
    expect(errs.subMateris[0]?.body).toBe("Isi bagian materi ke-1 wajib diisi.");
    expect(errs.targetCapaian).toBe("Setiap target belajar tidak boleh kosong.");
    expect(errs.learningPath).toBe("Setiap langkah urutan materi tidak boleh kosong.");
    expect(errs.practiceOptions).toBe("Setiap pilihan jawaban tidak boleh kosong.");
    expect(errs.note).toBeDefined();
  });

  it("ignores note changes in versionSnapshotKey but detects content/sources/checkedAt edits", () => {
    const form = formStateFromVersion("lit-dasar", {
      id: "v1",
      lesson_id: "lit-dasar",
      content: BUNDLED_MODULES[0],
      sources: ["https://oss.go.id"],
      checked_at: "2026-12-15",
      note: "Awal",
      author_id: null,
      created_at: "2026-12-15T00:00:00Z",
    });

    const initialKey = versionSnapshotKey(form);
    expect(versionSnapshotKey({ ...form, note: "Tambah catatan" })).toBe(initialKey);
    expect(versionSnapshotKey({ ...form, checkedAt: "2026-12-16" })).not.toBe(initialKey);
  });
});
