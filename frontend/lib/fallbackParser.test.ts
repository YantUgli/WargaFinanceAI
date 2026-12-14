import { describe, expect, it } from "vitest";
import { ASK_AMOUNT_REPLY, fallbackLocalParser } from "./fallbackParser";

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

  it("asks for the amount instead of confirming a Rp 0 record", () => {
    const result = fallbackLocalParser("beli gas");
    expect(result.nominal).toBe(0);
    expect(result.reply).toBe(ASK_AMOUNT_REPLY);
    expect(result.reply).not.toMatch(/dicatat(kan)?\b.*Rp/);
  });

  it.each([
    ["gaji karyawan 50rb", "operasional"],
    ["bayar sewa kios 300 ribu", "operasional"],
    ["sewa tenda 75rb", "operasional"],
    ["bayar listrik 120rb", "operasional"],
    ["token listrik 100k", "operasional"],
    ["isi bensin motor 30rb", "operasional"],
    ["upah tukang cuci piring 40rb", "operasional"],
    ["kulakan beras 5 karung 1,5 juta", "bahan_baku"],
    ["beli bahan jualan 200rb", "bahan_baku"],
    ["jajan anak 15rb", "pribadi"],
    ["piring pecah 35k", "kerugian"],
  ])("detects '%s' as an expense (%s)", (text, kategori) => {
    const result = fallbackLocalParser(text);
    expect(result.tipe).toBe("pengeluaran");
    expect(result.kategori).toBe(kategori);
    expect(result.nominal).toBeGreaterThan(0);
  });

  it("keeps sales of paid-for goods as income when a sales word is present", () => {
    const result = fallbackLocalParser("laku gas 3 tabung 66rb");
    expect(result.tipe).toBe("pemasukan");
    expect(result.kategori).toBe("penjualan");
    expect(result.nominal).toBe(66000);
  });

  it("reads decimal millions and ignores units like kg", () => {
    expect(fallbackLocalParser("kulakan beras 5 karung 1,5 juta").nominal).toBe(1500000);
    expect(fallbackLocalParser("beli ayam 12 kg 360000").nominal).toBe(360000);
  });

  it("records a capital injection separately from sales", () => {
    const result = fallbackLocalParser("suntik modal dari tabungan 2 juta");
    expect(result.tipe).toBe("pemasukan");
    expect(result.kategori).toBe("modal_masuk");
    expect(result.nominal).toBe(2000000);
  });
});

describe("fallbackLocalParser with an explicit today", () => {
  it("dates entries from the given day, not the machine clock", () => {
    expect(fallbackLocalParser("laku 150 ribu", "2026-12-15").tanggal).toBe("2026-12-15");
    expect(fallbackLocalParser("laku 150 ribu kemarin", "2026-12-15").tanggal).toBe("2026-12-14");
    expect(fallbackLocalParser("beli gas 22 ribu kemarin lusa", "2027-01-01").tanggal).toBe("2026-12-30");
  });
});
