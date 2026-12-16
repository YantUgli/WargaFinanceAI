import { describe, expect, it } from "vitest";
import { mapLessonApiError } from "./lessonsApi";

describe("mapLessonApiError", () => {
  it("maps publish_lesson RPC validation errors (22023) to plain Indonesian", () => {
    expect(
      mapLessonApiError({ code: "22023", message: "Cannot publish lesson lit-dasar: sources must not be empty" }),
    ).toBe("Belum bisa terbit: sumber rujukan belum diisi.");

    expect(
      mapLessonApiError({ code: "22023", message: "Cannot publish lesson lit-dasar: checked_at is required" }),
    ).toBe("Belum bisa terbit: tanggal cek fakta belum diisi.");

    expect(
      mapLessonApiError({ code: "22023", message: "Lesson version x does not belong to lesson y" }),
    ).toBe("Versi yang dipilih tidak cocok dengan materi ini.");
  });

  it("maps missing lesson RPC error (P0002)", () => {
    expect(mapLessonApiError({ code: "P0002", message: "Lesson nope not found" })).toBe(
      "Materi tidak ditemukan di server.",
    );
  });

  it("maps permission denied errors (42501)", () => {
    expect(
      mapLessonApiError({ code: "42501", message: "Permission denied: requires lesson.publish" }),
    ).toBe("Anda tidak punya izin untuk menerbitkan atau mengarsipkan materi.");

    expect(
      mapLessonApiError({ code: "42501", message: "permission denied for table lessons" }),
    ).toBe("Anda tidak punya izin untuk melakukan tindakan ini.");
  });

  it("maps duplicate and check constraint errors", () => {
    expect(mapLessonApiError({ code: "23505", message: "duplicate key value" })).toBe(
      "Kode alamat materi sudah dipakai. Gunakan kode lain.",
    );
    expect(
      mapLessonApiError({ code: "23514", message: 'new row violates check constraint "lessons_id_slug_check"' }),
    ).toBe("Kode alamat materi hanya boleh huruf kecil, angka, dan tanda hubung (3–40 karakter).");
    expect(
      mapLessonApiError({ code: "23514", message: 'violates check constraint "lesson_versions_content_id_check"' }),
    ).toBe("ID di dalam isi materi tidak sesuai dengan kode alamat materi.");
  });

  it("maps network fetch failures to offline Indonesian message", () => {
    expect(mapLessonApiError({ message: "Failed to fetch" })).toBe(
      "Tidak ada sambungan internet. Periksa jaringan Anda lalu coba lagi.",
    );
  });

  it("uses fallback for unknown errors", () => {
    expect(mapLessonApiError({ code: "99999", message: "weird" }, "Pesan khusus.")).toBe("Pesan khusus.");
  });
});
