import { describe, expect, it } from "vitest";
import { parseReportPayload } from "./parsePayload";

function makeValidPayload() {
  return {
    version: 1,
    shopName: "Warung Berkah",
    ownerName: "Ibu Siti",
    range: { start: "2026-12-01", end: "2026-12-16" },
    totals: {
      pemasukan: 200000,
      pengeluaran: 50000,
      untungBersih: 150000,
      modalMasuk: 100000,
      prive: 25000,
      kasMasuk: 300000,
      kasKeluar: 75000,
    },
    entries: [
      {
        id: "tx-1",
        deskripsi: "Laku nasi goreng 10 porsi",
        nominal: 200000,
        tipe: "pemasukan",
        kategori: "penjualan",
        tanggal: "2026-12-16",
      },
      {
        id: "tx-2",
        deskripsi: "Beli minyak goreng",
        nominal: 50000,
        tipe: "pengeluaran",
        kategori: "bahan_baku",
        tanggal: "2026-12-15",
      },
      {
        id: "tx-3",
        deskripsi: "Tambah modal harian",
        nominal: 100000,
        tipe: "pemasukan",
        kategori: "modal_masuk",
        tanggal: "2026-12-15",
      },
      {
        id: "tx-4",
        deskripsi: "Ambil uang jajan anak",
        nominal: 25000,
        tipe: "pengeluaran",
        kategori: "pribadi",
        tanggal: "2026-12-14",
      },
    ],
  };
}

describe("parseReportPayload", () => {
  it("parses a valid v1 payload and computes matching totals", () => {
    const result = parseReportPayload(makeValidPayload());
    expect(result).not.toBeNull();
    expect(result?.version).toBe(1);
    expect(result?.shopName).toBe("Warung Berkah");
    expect(result?.ownerName).toBe("Ibu Siti");
    expect(result?.range).toEqual({ start: "2026-12-01", end: "2026-12-16" });
    expect(result?.entries).toHaveLength(4);
    expect(result?.totals).toEqual({
      pemasukan: 200000,
      pengeluaran: 50000,
      untungBersih: 150000,
      modalMasuk: 100000,
      prive: 25000,
      kasMasuk: 300000,
      kasKeluar: 75000,
    });
  });

  it("returns null for non-object inputs", () => {
    expect(parseReportPayload(null)).toBeNull();
    expect(parseReportPayload(undefined)).toBeNull();
    expect(parseReportPayload("string")).toBeNull();
    expect(parseReportPayload(123)).toBeNull();
    expect(parseReportPayload([])).toBeNull();
  });

  it("returns null for wrong or missing version", () => {
    expect(parseReportPayload({ ...makeValidPayload(), version: 2 })).toBeNull();
    expect(parseReportPayload({ ...makeValidPayload(), version: "1" })).toBeNull();
    const { version: _v, ...withoutVersion } = makeValidPayload();
    expect(parseReportPayload(withoutVersion)).toBeNull();
  });

  it("returns null when outer shape fields are missing or invalid", () => {
    expect(parseReportPayload({ ...makeValidPayload(), shopName: 123 })).toBeNull();
    expect(parseReportPayload({ ...makeValidPayload(), ownerName: null })).toBeNull();
    expect(parseReportPayload({ ...makeValidPayload(), entries: "not-array" })).toBeNull();
    expect(parseReportPayload({ ...makeValidPayload(), range: null })).toBeNull();
    expect(
      parseReportPayload({ ...makeValidPayload(), range: { start: "2026-02-30", end: "2026-03-01" } }),
    ).toBeNull();
    expect(
      parseReportPayload({ ...makeValidPayload(), range: { start: "2026-12-16", end: "2026-12-01" } }),
    ).toBeNull();
  });

  it("drops malformed entries while preserving valid ones and recomputing totals", () => {
    const base = makeValidPayload();
    const result = parseReportPayload({
      ...base,
      entries: [
        base.entries[0],
        null,
        "bad-entry",
        { ...base.entries[1], nominal: -1000 }, // negative nominal
        { ...base.entries[1], nominal: 12.5 }, // non-integer nominal
        { ...base.entries[1], nominal: Number.NaN }, // non-finite nominal
        { ...base.entries[1], tipe: "hutang" }, // invalid tipe
        { ...base.entries[1], tanggal: "2026-13-01" }, // invalid ISO calendar date
        { ...base.entries[1], tanggal: "16-12-2026" }, // wrong date format
        { ...base.entries[1], deskripsi: "   " }, // blank description
        { ...base.entries[1], id: "" }, // blank id
        base.entries[1],
      ],
    });

    expect(result).not.toBeNull();
    expect(result?.entries).toHaveLength(2);
    expect(result?.entries.map((e) => e.id)).toEqual(["tx-1", "tx-2"]);
    expect(result?.totals).toEqual({
      pemasukan: 200000,
      pengeluaran: 50000,
      untungBersih: 150000,
      modalMasuk: 0,
      prive: 0,
      kasMasuk: 200000,
      kasKeluar: 50000,
    });
  });

  it("ignores tampered totals and recomputes them from surviving entries", () => {
    const base = makeValidPayload();
    const result = parseReportPayload({
      ...base,
      totals: {
        pemasukan: 999999999,
        pengeluaran: 0,
        untungBersih: 999999999,
        modalMasuk: 888888,
        prive: 777777,
        kasMasuk: 999999999,
        kasKeluar: 0,
      },
    });

    expect(result).not.toBeNull();
    expect(result?.totals).toEqual({
      pemasukan: 200000,
      pengeluaran: 50000,
      untungBersih: 150000,
      modalMasuk: 100000,
      prive: 25000,
      kasMasuk: 300000,
      kasKeluar: 75000,
    });
  });

  it("normalizes legacy income prive entries to modal_masuk", () => {
    const base = makeValidPayload();
    const result = parseReportPayload({
      ...base,
      entries: [
        {
          id: "tx-legacy",
          deskripsi: "Modal awal",
          nominal: 50000,
          tipe: "pemasukan",
          kategori: "prive",
          tanggal: "2026-12-16",
        },
      ],
    });

    expect(result).not.toBeNull();
    expect(result?.entries[0]?.kategori).toBe("modal_masuk");
    expect(result?.totals.modalMasuk).toBe(50000);
    expect(result?.totals.pemasukan).toBe(0);
  });
});
