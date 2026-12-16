import { describe, expect, it } from "vitest";
import type { LedgerEntry } from "@/lib/ledger";
import { buildReportPayload } from "./buildPayload";
import { MAX_REPORT_ENTRIES } from "./types";

function makeEntry(over: Partial<LedgerEntry> = {}): LedgerEntry {
  return {
    id: over.id ?? "tx-1",
    deskripsi: over.deskripsi ?? "Jualan",
    nominal: over.nominal ?? 50000,
    tipe: over.tipe ?? "pemasukan",
    kategori: over.kategori ?? "penjualan",
    tanggal: over.tanggal ?? "2026-12-10",
  };
}

describe("buildReportPayload", () => {
  it("includes range edges inclusively and sorts by tanggal then original order", () => {
    const entries: LedgerEntry[] = [
      makeEntry({ id: "before", tanggal: "2026-12-09" }),
      makeEntry({ id: "end-first", tanggal: "2026-12-16", nominal: 20000 }),
      makeEntry({ id: "start", tanggal: "2026-12-10", nominal: 10000 }),
      makeEntry({ id: "mid", tanggal: "2026-12-13", nominal: 30000 }),
      makeEntry({ id: "end-second", tanggal: "2026-12-16", nominal: 40000 }),
      makeEntry({ id: "after", tanggal: "2026-12-17" }),
    ];

    const res = buildReportPayload({
      entries,
      ownerName: " Sari ",
      shopName: " Warung Sari ",
      rangeStart: "2026-12-10",
      rangeEnd: "2026-12-16",
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.payload.version).toBe(1);
    expect(res.payload.ownerName).toBe("Sari");
    expect(res.payload.shopName).toBe("Warung Sari");
    expect(res.payload.range).toEqual({ start: "2026-12-10", end: "2026-12-16" });
    expect(res.payload.entries.map((e) => e.id)).toEqual(["start", "mid", "end-first", "end-second"]);
  });

  it("strips any extra keys so only the six LedgerEntry fields remain", () => {
    const noisy = {
      ...makeEntry({ id: "tx-noisy", tanggal: "2026-12-10" }),
      secretNote: "jangan ikut",
      txStatus: "recorded",
      extraNested: { foo: "bar" },
    } as unknown as LedgerEntry;

    const res = buildReportPayload({
      entries: [noisy],
      ownerName: "Budi",
      shopName: "Warung Budi",
      rangeStart: "2026-12-10",
      rangeEnd: "2026-12-10",
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.payload.entries).toHaveLength(1);
    expect(Object.keys(res.payload.entries[0]).sort()).toEqual([
      "deskripsi",
      "id",
      "kategori",
      "nominal",
      "tanggal",
      "tipe",
    ]);
  });

  it("computes totals matching computeTotals (excluding modal_masuk and prive from profit)", () => {
    const entries: LedgerEntry[] = [
      makeEntry({ id: "sale", tipe: "pemasukan", kategori: "penjualan", nominal: 500000, tanggal: "2026-12-10" }),
      makeEntry({ id: "capital", tipe: "pemasukan", kategori: "modal_masuk", nominal: 1000000, tanggal: "2026-12-11" }),
      makeEntry({ id: "cost", tipe: "pengeluaran", kategori: "bahan_baku", nominal: 200000, tanggal: "2026-12-12" }),
      makeEntry({ id: "prive-1", tipe: "pengeluaran", kategori: "pribadi", nominal: 50000, tanggal: "2026-12-13" }),
      makeEntry({ id: "prive-2", tipe: "pengeluaran", kategori: "prive", nominal: 25000, tanggal: "2026-12-14" }),
      makeEntry({ id: "out-of-range", tipe: "pemasukan", kategori: "penjualan", nominal: 999999, tanggal: "2026-12-01" }),
    ];

    const res = buildReportPayload({
      entries,
      ownerName: "Budi",
      shopName: "Warung Budi",
      rangeStart: "2026-12-10",
      rangeEnd: "2026-12-16",
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.payload.totals).toEqual({
      pemasukan: 500000,
      pengeluaran: 200000,
      untungBersih: 300000,
      modalMasuk: 1000000,
      prive: 75000,
      kasMasuk: 1500000,
      kasKeluar: 275000,
    });
  });

  it("returns empty when no entries fall in the range", () => {
    const res = buildReportPayload({
      entries: [makeEntry({ tanggal: "2026-12-01" })],
      ownerName: "Budi",
      shopName: "Warung Budi",
      rangeStart: "2026-12-10",
      rangeEnd: "2026-12-16",
    });

    expect(res).toEqual({ ok: false, reason: "empty" });
  });

  it("returns too_many when entries in range exceed MAX_REPORT_ENTRIES", () => {
    const entries: LedgerEntry[] = Array.from({ length: MAX_REPORT_ENTRIES + 1 }, (_, i) =>
      makeEntry({ id: `tx-${i}`, tanggal: "2026-12-10" }),
    );
    const extraOutsideRange = makeEntry({ id: "outside", tanggal: "2026-12-01" });

    const tooMany = buildReportPayload({
      entries: [...entries, extraOutsideRange],
      ownerName: "Budi",
      shopName: "Warung Budi",
      rangeStart: "2026-12-10",
      rangeEnd: "2026-12-10",
    });
    expect(tooMany).toEqual({ ok: false, reason: "too_many" });

    const exactLimit = buildReportPayload({
      entries: entries.slice(0, MAX_REPORT_ENTRIES),
      ownerName: "Budi",
      shopName: "Warung Budi",
      rangeStart: "2026-12-10",
      rangeEnd: "2026-12-10",
    });
    expect(exactLimit.ok).toBe(true);
  });

  it("returns bad_range when end < start, span exceeds 366 days, or dates are invalid", () => {
    const entries = [makeEntry({ tanggal: "2026-12-10" })];

    expect(
      buildReportPayload({
        entries,
        ownerName: "Budi",
        shopName: "Warung Budi",
        rangeStart: "2026-12-16",
        rangeEnd: "2026-12-15",
      }),
    ).toEqual({ ok: false, reason: "bad_range" });

    // 367 days difference is rejected
    expect(
      buildReportPayload({
        entries,
        ownerName: "Budi",
        shopName: "Warung Budi",
        rangeStart: "2025-12-14",
        rangeEnd: "2026-12-16",
      }),
    ).toEqual({ ok: false, reason: "bad_range" });

    // Exactly 366 days difference matches the SQL check (range_end - range_start <= 366)
    expect(
      buildReportPayload({
        entries,
        ownerName: "Budi",
        shopName: "Warung Budi",
        rangeStart: "2025-12-15",
        rangeEnd: "2026-12-16",
      }).ok,
    ).toBe(true);

    // Invalid calendar date
    expect(
      buildReportPayload({
        entries,
        ownerName: "Budi",
        shopName: "Warung Budi",
        rangeStart: "2026-02-30",
        rangeEnd: "2026-03-01",
      }),
    ).toEqual({ ok: false, reason: "bad_range" });
  });
});
