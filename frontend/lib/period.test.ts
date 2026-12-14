import { describe, expect, it } from "vitest";
import {
  consecutiveDays,
  dayStatus,
  filterByPeriod,
  inPeriod,
  localISODate,
  periodDays,
  periodStart,
  periodTarget,
  periodTotals,
  shiftDays,
  targetRatio,
} from "./period";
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

describe("localISODate", () => {
  it("uses the local calendar date, not UTC", () => {
    // 00:30 local time on 14 Dec must stay the 14th in every timezone
    expect(localISODate(new Date(2026, 11, 14, 0, 30))).toBe("2026-12-14");
  });
});

describe("shiftDays", () => {
  it("crosses month and year boundaries", () => {
    expect(shiftDays("2026-12-01", -1)).toBe("2026-11-30");
    expect(shiftDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("periods", () => {
  it("computes period starts", () => {
    expect(periodStart("hari", TODAY)).toBe(TODAY);
    expect(periodStart("7hari", TODAY)).toBe("2026-12-08");
    expect(periodStart("bulan", TODAY)).toBe("2026-12-01");
    expect(periodStart("semua", TODAY)).toBeNull();
  });

  it("includes today and excludes future dates", () => {
    expect(inPeriod("2026-12-08", "7hari", TODAY)).toBe(true);
    expect(inPeriod("2026-12-07", "7hari", TODAY)).toBe(false);
    expect(inPeriod("2026-12-15", "bulan", TODAY)).toBe(false);
    expect(inPeriod("2020-01-01", "semua", TODAY)).toBe(true);
  });

  it("scales the daily target by the days the period covers", () => {
    expect(periodDays("bulan", TODAY)).toBe(14);
    expect(periodTarget(350000, "hari", TODAY)).toBe(350000);
    expect(periodTarget(350000, "7hari", TODAY)).toBe(2450000);
    expect(periodTarget(350000, "bulan", TODAY)).toBe(4900000);
    expect(periodTarget(350000, "semua", TODAY)).toBeNull();
  });

  it("totals only the entries inside the period", () => {
    const ledger = [
      entry("a", TODAY, 500000, "pemasukan", "penjualan"),
      entry("b", TODAY, 220000, "pengeluaran", "bahan_baku"),
      entry("c", "2026-12-13", 420000, "pemasukan", "penjualan"),
      entry("d", "2026-11-30", 90000, "pengeluaran", "operasional"),
    ];
    expect(filterByPeriod(ledger, "hari", TODAY).map((t) => t.id)).toEqual(["a", "b"]);
    expect(periodTotals(ledger, "hari", TODAY).untungBersih).toBe(280000);
    expect(periodTotals(ledger, "bulan", TODAY).untungBersih).toBe(700000);
    expect(periodTotals(ledger, "semua", TODAY).untungBersih).toBe(610000);
  });
});

describe("dayStatus", () => {
  it("names where the day stands against the target", () => {
    expect(dayStatus(400000, 350000)).toEqual({ kind: "tembus", gap: 0 });
    expect(dayStatus(287000, 350000)).toEqual({ kind: "kurang", gap: 63000 });
    expect(dayStatus(-15000, 350000)).toEqual({ kind: "rugi", gap: 15000 });
    expect(dayStatus(0, 350000, false)).toEqual({ kind: "kosong", gap: 0 });
  });
});

describe("targetRatio", () => {
  it("never goes negative and has no target for 'semua'", () => {
    expect(targetRatio(-5000, 350000)).toBe(0);
    expect(targetRatio(175000, 350000)).toBe(0.5);
    expect(targetRatio(100, null)).toBe(0);
  });
});

describe("consecutiveDays", () => {
  it("starts at zero and counts calendar days, not quiz passes", () => {
    expect(consecutiveDays([], TODAY)).toBe(0);
    expect(consecutiveDays(["2026-12-14", "2026-12-14"], TODAY)).toBe(1);
    expect(consecutiveDays(["2026-12-12", "2026-12-13", "2026-12-14"], TODAY)).toBe(3);
    // Yesterday still counts until today ends
    expect(consecutiveDays(["2026-12-12", "2026-12-13"], TODAY)).toBe(2);
    expect(consecutiveDays(["2026-12-10", "2026-12-14"], TODAY)).toBe(1);
  });
});
