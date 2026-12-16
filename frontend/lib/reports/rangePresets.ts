import { localISODate, shiftDays } from "@/lib/period";

export type RangePreset = "7hari" | "bulan_ini" | "bulan_lalu" | "custom";

export interface RangePresetOption {
  id: RangePreset;
  label: string;
}

export const RANGE_PRESETS: readonly RangePresetOption[] = [
  { id: "7hari", label: "7 hari terakhir" },
  { id: "bulan_ini", label: "Bulan ini" },
  { id: "bulan_lalu", label: "Bulan lalu" },
  { id: "custom", label: "Pilih tanggal sendiri" },
];

/**
 * Resolves a non-custom preset into inclusive local calendar dates ("YYYY-MM-DD").
 * Built on `localISODate` / `shiftDays` so dates stay in the device's local calendar.
 */
export function resolvePresetRange(
  preset: Exclude<RangePreset, "custom">,
  today: string = localISODate(),
): { start: string; end: string } {
  switch (preset) {
    case "7hari":
      return {
        start: shiftDays(today, -6),
        end: today,
      };
    case "bulan_ini":
      return {
        start: `${today.slice(0, 7)}-01`,
        end: today,
      };
    case "bulan_lalu": {
      const [year, month] = today.split("-").map(Number);
      const start = localISODate(new Date(year, month - 2, 1));
      const end = localISODate(new Date(year, month - 1, 0));
      return { start, end };
    }
  }
}
