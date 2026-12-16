import { afterEach, describe, expect, it, vi } from "vitest";
import { mapOwnerReportError } from "./ownerReportsApi";

describe("mapOwnerReportError", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("maps P0002 not-registered pendamping error with a plain sign-up hint", () => {
    const msg = mapOwnerReportError({
      code: "P0002",
      message: "Pendamping dengan email ini belum terdaftar",
    });
    expect(msg).toContain("Pendamping dengan email ini belum terdaftar");
    expect(msg).toMatch(/daftar sebagai Pendamping/i);
  });

  it("maps 22023 too many active reports and invalid expiry days", () => {
    expect(
      mapOwnerReportError({
        code: "22023",
        message: "Too many active reports",
      }),
    ).toBe(
      "Laporan aktif yang Anda bagikan sudah mencapai batas (20 laporan). Cabut salah satu laporan yang masih aktif terlebih dahulu.",
    );

    expect(
      mapOwnerReportError({
        code: "22023",
        message: "expires_in_days must be 7, 30 or 90",
      }),
    ).toBe("Pilihan masa berlaku laporan hanya 7, 30, atau 90 hari.");
  });

  it("maps check constraint errors (23514)", () => {
    expect(
      mapOwnerReportError({
        code: "23514",
        message: 'new row violates check constraint "shared_reports_range_max_days_check"',
      }),
    ).toBe("Rentang tanggal terlalu panjang (maksimal 366 hari).");

    expect(
      mapOwnerReportError({
        code: "23514",
        message: 'new row violates check constraint "shared_reports_range_check"',
      }),
    ).toBe("Tanggal selesai harus sama atau setelah tanggal mulai.");
  });

  it("maps permission denied and already-revoked errors (42501)", () => {
    expect(
      mapOwnerReportError({
        code: "42501",
        message: "Report already revoked",
      }),
    ).toBe("Laporan ini sudah dicabut sebelumnya.");

    expect(
      mapOwnerReportError({
        code: "42501",
        message: "Permission denied: requires report.share",
      }),
    ).toBe("Anda tidak punya izin untuk membagikan atau mengubah laporan ini.");
  });

  it("maps offline navigator and network fetch errors to a plain offline message", () => {
    expect(mapOwnerReportError({ message: "Failed to fetch" })).toBe(
      "Tidak ada sambungan internet. Periksa jaringan Anda lalu coba lagi.",
    );

    vi.stubGlobal("navigator", { onLine: false });
    expect(mapOwnerReportError({ code: "500", message: "anything" })).toBe(
      "Tidak ada sambungan internet. Periksa jaringan Anda lalu coba lagi.",
    );
  });

  it("returns generic fallback for unknown errors", () => {
    expect(mapOwnerReportError({ code: "99999", message: "unexpected" })).toBe(
      "Terjadi kendala saat menghubungi server. Silakan coba lagi.",
    );
    expect(mapOwnerReportError({ code: "99999" }, "Pesan khusus.")).toBe("Pesan khusus.");
  });
});
