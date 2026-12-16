import { describe, expect, it } from "vitest";
import { RANGE_PRESETS, resolvePresetRange } from "./rangePresets";

describe("RANGE_PRESETS", () => {
  it("lists the four required presets in plain Indonesian", () => {
    expect(RANGE_PRESETS.map((p) => p.label)).toEqual([
      "7 hari terakhir",
      "Bulan ini",
      "Bulan lalu",
      "Pilih tanggal sendiri",
    ]);
  });
});

describe("resolvePresetRange", () => {
  it("computes 7 hari terakhir inclusively ending today", () => {
    expect(resolvePresetRange("7hari", "2026-12-16")).toEqual({
      start: "2026-12-10",
      end: "2026-12-16",
    });
    expect(resolvePresetRange("7hari", "2026-01-03")).toEqual({
      start: "2025-12-28",
      end: "2026-01-03",
    });
  });

  it("computes Bulan ini from the 1st of the month through today", () => {
    expect(resolvePresetRange("bulan_ini", "2026-12-16")).toEqual({
      start: "2026-12-01",
      end: "2026-12-16",
    });
    expect(resolvePresetRange("bulan_ini", "2026-12-01")).toEqual({
      start: "2026-12-01",
      end: "2026-12-01",
    });
  });

  it("computes Bulan lalu including year rollovers and leap-year February", () => {
    expect(resolvePresetRange("bulan_lalu", "2026-12-16")).toEqual({
      start: "2026-11-01",
      end: "2026-11-30",
    });
    expect(resolvePresetRange("bulan_lalu", "2026-01-10")).toEqual({
      start: "2025-12-01",
      end: "2025-12-31",
    });
    expect(resolvePresetRange("bulan_lalu", "2024-03-05")).toEqual({
      start: "2024-02-01",
      end: "2024-02-29",
    });
    expect(resolvePresetRange("bulan_lalu", "2026-03-05")).toEqual({
      start: "2026-02-01",
      end: "2026-02-28",
    });
  });
});
