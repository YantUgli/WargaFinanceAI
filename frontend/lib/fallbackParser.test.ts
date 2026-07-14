import { describe, expect, it } from "vitest";
import { fallbackLocalParser } from "./fallbackParser";

describe("fallbackLocalParser", () => {
  it("parses a sales message with unit count and 'ribu' suffix", () => {
    const result = fallbackLocalParser("laku 12 porsi 20rb");
    expect(result.tipe).toBe("pemasukan");
    expect(result.nominal).toBe(20000);
    expect(result.kategori).toBe("penjualan");
  });

  it("parses an expense message with 'ribu' suffix", () => {
    const result = fallbackLocalParser("beli gas 45 ribu");
    expect(result.tipe).toBe("pengeluaran");
    expect(result.nominal).toBe(45000);
    expect(result.kategori).toBe("operasional");
  });

  it("falls back to nominal 0 when no number can be found", () => {
    const result = fallbackLocalParser("halo apa kabar");
    expect(result.nominal).toBe(0);
    expect(result.tanggal).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
