import { describe, expect, it } from "vitest";
import {
  formatDateRange,
  formatExpiryDate,
  mapPendampingApiError,
  REPORT_UNAVAILABLE_MESSAGE,
} from "./pendampingApi";

describe("mapPendampingApiError", () => {
  it("maps not-found and invalid-uuid errors to revoked/expired Indonesian message", () => {
    expect(mapPendampingApiError({ code: "PGRST116", message: "The result contains 0 rows" })).toBe(
      REPORT_UNAVAILABLE_MESSAGE,
    );
    expect(mapPendampingApiError({ code: "P0002", message: "not found" })).toBe(
      REPORT_UNAVAILABLE_MESSAGE,
    );
    expect(mapPendampingApiError({ code: "22P02", message: "invalid input syntax for type uuid" })).toBe(
      REPORT_UNAVAILABLE_MESSAGE,
    );
  });

  it("maps RLS / permission errors cleanly", () => {
    expect(
      mapPendampingApiError({
        code: "42501",
        message: 'new row violates row-level security policy for table "report_notes"',
      }),
    ).toBe("Catatan belum bisa dikirim karena laporan sudah dicabut atau sudah lewat masa berlakunya.");

    expect(
      mapPendampingApiError({
        code: "42501",
        message: "permission denied for table shared_reports",
      }),
    ).toBe("Anda tidak punya izin untuk membuka atau memberi catatan pada laporan ini.");
  });

  it("maps note length check constraint errors", () => {
    expect(
      mapPendampingApiError({
        code: "23514",
        message: 'new row violates check constraint "report_notes_body_check"',
      }),
    ).toBe("Catatan harus berisi 1 sampai 1.000 huruf.");
  });

  it("maps foreign key errors for lesson_id and report_id", () => {
    expect(
      mapPendampingApiError({
        code: "23503",
        message: 'insert or update on table "report_notes" violates foreign key constraint "report_notes_lesson_id_fkey"',
      }),
    ).toBe("Materi yang disarankan tidak ditemukan atau belum terbit.");

    expect(
      mapPendampingApiError({
        code: "23503",
        message: 'violates foreign key constraint "report_notes_report_id_fkey"',
      }),
    ).toBe(REPORT_UNAVAILABLE_MESSAGE);
  });

  it("maps network fetch failures to offline Indonesian message", () => {
    expect(mapPendampingApiError({ message: "Failed to fetch" })).toBe(
      "Tidak ada sambungan internet. Periksa jaringan Anda lalu coba lagi.",
    );
  });

  it("uses fallback for unknown errors", () => {
    expect(mapPendampingApiError({ code: "99999", message: "unknown" }, "Pesan cadangan.")).toBe(
      "Pesan cadangan.",
    );
  });
});

describe("pendamping date formatters", () => {
  it("formats single-day and multi-day ranges", () => {
    expect(formatDateRange("2026-12-16", "2026-12-16")).toBe("Rabu, 16 Desember 2026");
    expect(formatDateRange("2026-12-01", "2026-12-16")).toBe("1 Desember 2026 – 16 Desember 2026");
  });

  it("formats expiry timestamp and keeps invalid input safe", () => {
    expect(formatExpiryDate("2027-01-15T00:00:00Z")).toContain("2027");
    expect(formatExpiryDate("not-a-date")).toBe("not-a-date");
  });
});
