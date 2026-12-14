import { describe, expect, it } from "vitest";
import { isValidISODate, jakartaISODate, resolveEntryDate, resolveLocalDate } from "./serverDate";

// 18:30 UTC on 14 Dec = 01:30 WIB on 15 Dec
const NOW = new Date("2026-12-14T18:30:00Z");

describe("isValidISODate", () => {
  it("accepts real dates in strict YYYY-MM-DD", () => {
    expect(isValidISODate("2026-12-15")).toBe(true);
    expect(isValidISODate("2028-02-29")).toBe(true);
  });

  it("rejects other shapes and impossible dates", () => {
    for (const bad of ["2026-02-30", "2026-13-01", "2026-12-5", "15-12-2026", "2026-12-15T00:00", " 2026-12-15", "", null, 20261215]) {
      expect(isValidISODate(bad)).toBe(false);
    }
  });
});

describe("jakartaISODate", () => {
  it("returns the WIB date, not the UTC date", () => {
    expect(jakartaISODate(NOW)).toBe("2026-12-15");
    expect(jakartaISODate(new Date("2026-12-14T16:59:59Z"))).toBe("2026-12-14");
  });
});

describe("resolveLocalDate", () => {
  it("uses a valid localDate from the device", () => {
    expect(resolveLocalDate("2026-12-15", NOW)).toBe("2026-12-15");
    expect(resolveLocalDate("2026-12-14", NOW)).toBe("2026-12-14");
    expect(resolveLocalDate("2026-12-13", NOW)).toBe("2026-12-13");
  });

  it("falls back to Asia/Jakarta when localDate is missing or invalid", () => {
    expect(resolveLocalDate(undefined, NOW)).toBe("2026-12-15");
    expect(resolveLocalDate("", NOW)).toBe("2026-12-15");
    expect(resolveLocalDate("2026-02-30", NOW)).toBe("2026-12-15");
    expect(resolveLocalDate("15/12/2026", NOW)).toBe("2026-12-15");
    expect(resolveLocalDate(42, NOW)).toBe("2026-12-15");
  });

  it("rejects dates more than one day from the server's UTC date", () => {
    expect(resolveLocalDate("2026-12-16", NOW)).toBe("2026-12-15");
    expect(resolveLocalDate("2026-12-12", NOW)).toBe("2026-12-15");
    expect(resolveLocalDate("1999-01-01", NOW)).toBe("2026-12-15");
  });

  it("handles month and year boundaries", () => {
    const newYearUtc = new Date("2026-12-31T20:00:00Z"); // 03:00 WIB on 1 Jan
    expect(resolveLocalDate("2027-01-01", newYearUtc)).toBe("2027-01-01");
    expect(resolveLocalDate(undefined, newYearUtc)).toBe("2027-01-01");
  });
});

describe("resolveEntryDate", () => {
  const today = "2026-12-15";

  it("uses today when the message names no day, whatever the model returned", () => {
    expect(resolveEntryDate("2026-12-14", "laku 12 porsi 240rb", today)).toBe(today);
    expect(resolveEntryDate(undefined, "beli gas 22 ribu", today)).toBe(today);
  });

  it("keeps the model's date when the owner named a day", () => {
    expect(resolveEntryDate("2026-12-14", "laku 10 porsi 150 ribu kemarin", today)).toBe("2026-12-14");
    expect(resolveEntryDate("2026-12-01", "beli gas 22 ribu tanggal 1", today)).toBe("2026-12-01");
  });

  it("ignores invalid or future dates even with a day named", () => {
    expect(resolveEntryDate("2026-12-16", "laku 150 ribu kemarin", today)).toBe(today);
    expect(resolveEntryDate("2026-02-30", "laku 150 ribu kemarin", today)).toBe(today);
    expect(resolveEntryDate("kemarin", "laku 150 ribu kemarin", today)).toBe(today);
  });
});
