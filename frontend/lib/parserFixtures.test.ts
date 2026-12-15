import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { fallbackLocalParser } from "./fallbackParser";

// Shared with flutter/test/parser_fixtures_test.dart so both offline parsers keep agreeing.
interface ParserCase {
  input: string;
  expected: { nominal: number; tipe: string; kategori: string };
  daysAgo?: number;
  note?: string;
}

const TODAY = "2026-12-15";
const cases: ParserCase[] = JSON.parse(
  readFileSync(path.resolve(__dirname, "../../fixtures/parser-cases.json"), "utf8"),
);

function daysBefore(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

describe("shared parser fixtures", () => {
  it("has cases", () => {
    expect(cases.length).toBeGreaterThan(0);
  });

  it.each(cases.map((c) => [c.input, c] as const))("%s", (_input, c) => {
    const result = fallbackLocalParser(c.input, TODAY);
    expect({ nominal: result.nominal, tipe: result.tipe, kategori: result.kategori }).toEqual(c.expected);
    expect(result.tanggal).toBe(daysBefore(TODAY, c.daysAgo ?? 0));
  });
});
