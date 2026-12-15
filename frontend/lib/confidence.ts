import type { LedgerEntry, TxType } from "./ledger";

/** Where a parse result came from: the AI model or the deterministic fallback parser */
export type ParseSource = "ai" | "fallback";

/** Why an entry needs a check before it counts */
export type DraftReason = "offline" | "outlier";

/** An amount above this many times the usual (median) amount is an outlier */
export const OUTLIER_FACTOR = 10;
/** Minimum number of earlier entries of the same type before outliers are judged */
export const OUTLIER_MIN_ENTRIES = 5;

export function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * True when `nominal` is more than 10x the median amount of the existing
 * entries of the same type, and there are at least 5 such entries.
 */
export function isAmountOutlier(
  nominal: number,
  tipe: TxType,
  existing: ReadonlyArray<Pick<LedgerEntry, "nominal" | "tipe">>
): boolean {
  const amounts = existing.filter((t) => t.tipe === tipe && t.nominal > 0).map((t) => t.nominal);
  if (amounts.length < OUTLIER_MIN_ENTRIES) return false;
  return nominal > OUTLIER_FACTOR * median(amounts);
}

/**
 * Decides whether a parsed entry is saved right away (null) or shown as a
 * draft to confirm first (the reason). Fallback parser results come first.
 */
export function draftReason(input: {
  source: ParseSource;
  nominal: number;
  tipe: TxType;
  existing: ReadonlyArray<Pick<LedgerEntry, "nominal" | "tipe">>;
}): DraftReason | null {
  if (input.source === "fallback") return "offline";
  if (isAmountOutlier(input.nominal, input.tipe, input.existing)) return "outlier";
  return null;
}
