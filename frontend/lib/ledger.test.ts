import { describe, expect, it } from "vitest";
import { computeTotals, normalizeEntry, sanitizeDraft, type LedgerEntry } from "./ledger";

const tx = (over: Partial<LedgerEntry>): LedgerEntry => ({
  id: Math.random().toString(36),
  deskripsi: "x",
  nominal: 0,
  tipe: "pemasukan",
  kategori: "penjualan",
  tanggal: "2026-12-14",
  ...over,
});

describe("computeTotals", () => {
  it("excludes capital injection and prive from profit but keeps them in cash flow", () => {
    const totals = computeTotals([
      tx({ nominal: 500000, tipe: "pemasukan", kategori: "penjualan" }),
      tx({ nominal: 1000000, tipe: "pemasukan", kategori: "modal_masuk" }),
      tx({ nominal: 200000, tipe: "pengeluaran", kategori: "bahan_baku" }),
      tx({ nominal: 50000, tipe: "pengeluaran", kategori: "pribadi" }),
    ]);
    expect(totals.pemasukan).toBe(500000);
    expect(totals.pengeluaran).toBe(200000);
    expect(totals.untungBersih).toBe(300000);
    expect(totals.modalMasuk).toBe(1000000);
    expect(totals.prive).toBe(50000);
    expect(totals.kasMasuk).toBe(1500000);
    expect(totals.kasKeluar).toBe(250000);
  });
});

describe("normalizeEntry", () => {
  it("re-keys legacy income stored as 'prive' to modal_masuk", () => {
    expect(normalizeEntry(tx({ tipe: "pemasukan", kategori: "prive" })).kategori).toBe("modal_masuk");
    expect(normalizeEntry(tx({ tipe: "pengeluaran", kategori: "prive" })).kategori).toBe("prive");
  });
});

describe("sanitizeDraft", () => {
  it("coerces untrusted parse results", () => {
    expect(sanitizeDraft({ nominal: "Rp 20.000", tipe: "pengeluaran", kategori: "prive" })).toEqual({
      deskripsi: "Transaksi",
      nominal: 20000,
      tipe: "pengeluaran",
      kategori: "pribadi",
    });
    expect(sanitizeDraft({ nominal: "abc", tipe: "??", kategori: "nope" })).toMatchObject({
      nominal: 0,
      tipe: "pemasukan",
      kategori: "lain_lain",
    });
  });
});
