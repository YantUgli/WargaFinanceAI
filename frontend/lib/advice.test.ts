import { describe, expect, it } from "vitest";
import { cashAdvice } from "./advice";
import type { LedgerEntry } from "./ledger";

const entry = (id: string, tanggal: string, nominal: number, tipe: LedgerEntry["tipe"], kategori: string): LedgerEntry => ({
  id,
  deskripsi: id,
  nominal,
  tipe,
  kategori,
  tanggal,
});

const TODAY = "2026-12-14";
const YESTERDAY = "2026-12-13";

describe("cashAdvice", () => {
  it("says there is nothing yet when the window is empty", () => {
    const advice = cashAdvice([], "hari", TODAY);
    expect(advice.kind).toBe("kosong");
    expect(advice.lines).toHaveLength(1);
  });

  it("does not call a morning kulakan safe or alarming: it names it and judges the week", () => {
    const entries = [
      entry("kulakan", TODAY, 150000, "pengeluaran", "bahan_baku"),
      entry("laku-kemarin", YESTERDAY, 600000, "pemasukan", "penjualan"),
      entry("belanja-kemarin", YESTERDAY, 200000, "pengeluaran", "bahan_baku"),
    ];
    const advice = cashAdvice(entries, "hari", TODAY);
    expect(advice.lines[0]).toContain("Hari ini baru ada uang keluar Rp 150.000");
    // Week: 600.000 in, 350.000 out -> Rp 58 of every Rp 100 goes back out
    expect(advice.kind).toBe("untung");
    expect(advice.lines[1]).toContain("Rp 58 keluar");
    expect(advice.lines[1]).toContain("Rp 42, jadi untung");
  });

  it("flags a window with spending but no sales recorded", () => {
    const entries = [entry("kulakan", TODAY, 150000, "pengeluaran", "bahan_baku")];
    const advice = cashAdvice(entries, "hari", TODAY);
    expect(advice.kind).toBe("belum-jualan");
    expect(advice.lines).toHaveLength(2);
    expect(advice.lines[1]).toContain("belum ada jualan yang dicatat");
  });

  it("names a loss when expenses exceed income over the window", () => {
    const entries = [
      entry("laku", YESTERDAY, 100000, "pemasukan", "penjualan"),
      entry("belanja", YESTERDAY, 180000, "pengeluaran", "bahan_baku"),
    ];
    const advice = cashAdvice(entries, "7hari", TODAY);
    expect(advice.kind).toBe("rugi");
    expect(advice.lines).toEqual([
      "7 hari terakhir uang keluar Rp 180.000, lebih besar dari uang masuk Rp 100.000. Lihat belanja yang paling besar di Riwayat harian.",
    ]);
  });

  it("calls a margin thin above 85% spent", () => {
    const entries = [
      entry("laku", TODAY, 100000, "pemasukan", "penjualan"),
      entry("belanja", TODAY, 90000, "pengeluaran", "bahan_baku"),
    ];
    expect(cashAdvice(entries, "hari", TODAY).kind).toBe("tipis");
  });

  it("ignores personal withdrawals and capital injections, like the totals do", () => {
    const entries = [
      entry("laku", TODAY, 100000, "pemasukan", "penjualan"),
      entry("modal", TODAY, 1000000, "pemasukan", "modal_masuk"),
      entry("prive", TODAY, 95000, "pengeluaran", "pribadi"),
    ];
    const advice = cashAdvice(entries, "hari", TODAY);
    expect(advice.kind).toBe("untung");
    expect(advice.lines).toEqual([
      "7 hari terakhir, dari setiap Rp 100 uang masuk, Rp 0 keluar untuk belanja dan biaya. Sisanya, Rp 100, jadi untung.",
    ]);
  });

  it("judges the month on its own window", () => {
    const entries = [entry("laku-awal-bulan", "2026-12-01", 500000, "pemasukan", "penjualan")];
    expect(cashAdvice(entries, "7hari", TODAY).kind).toBe("kosong");
    expect(cashAdvice(entries, "bulan", TODAY).kind).toBe("untung");
  });
});
