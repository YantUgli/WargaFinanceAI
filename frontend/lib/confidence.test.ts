import { describe, expect, it } from "vitest";
import { draftReason, isAmountOutlier, median } from "./confidence";
import type { TxType } from "./ledger";

const entries = (tipe: TxType, amounts: number[]) => amounts.map((nominal) => ({ tipe, nominal }));

describe("median", () => {
  it("handles empty, odd and even lists", () => {
    expect(median([])).toBe(0);
    expect(median([5, 1, 3])).toBe(3);
    expect(median([1, 2, 3, 10])).toBe(2.5);
  });
});

describe("isAmountOutlier", () => {
  const five = entries("pemasukan", [10000, 20000, 20000, 30000, 40000]); // median 20000

  it("needs at least 5 entries of the same type", () => {
    expect(isAmountOutlier(10_000_000, "pemasukan", five.slice(0, 4))).toBe(false);
    expect(isAmountOutlier(10_000_000, "pemasukan", five)).toBe(true);
  });

  it("is strictly more than 10x the median", () => {
    expect(isAmountOutlier(200000, "pemasukan", five)).toBe(false);
    expect(isAmountOutlier(200001, "pemasukan", five)).toBe(true);
  });

  it("only compares against the same type", () => {
    const mixed = [...five, ...entries("pengeluaran", [1000, 1000, 1000, 1000, 1000])];
    expect(isAmountOutlier(100000, "pengeluaran", mixed)).toBe(true);
    expect(isAmountOutlier(100000, "pemasukan", mixed)).toBe(false);
    expect(isAmountOutlier(100000, "pengeluaran", five)).toBe(false);
  });
});

describe("draftReason", () => {
  const five = entries("pengeluaran", [10000, 10000, 10000, 10000, 10000]);

  it("treats fallback results as drafts", () => {
    expect(draftReason({ source: "fallback", nominal: 5000, tipe: "pengeluaran", existing: [] })).toBe("offline");
  });

  it("flags outliers from the AI", () => {
    expect(draftReason({ source: "ai", nominal: 500000, tipe: "pengeluaran", existing: five })).toBe("outlier");
  });

  it("saves ordinary AI results immediately", () => {
    expect(draftReason({ source: "ai", nominal: 50000, tipe: "pengeluaran", existing: five })).toBeNull();
  });

  it("reports offline even when the amount is also an outlier", () => {
    expect(draftReason({ source: "fallback", nominal: 500000, tipe: "pengeluaran", existing: five })).toBe("offline");
  });
});
