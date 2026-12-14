import React from "react";
import { formatNumber } from "@/lib/format";

export type AmountSize = "lembar" | "row" | "note";

const SIZE_CLASS: Record<AmountSize, string> = {
  lembar: "text-amount-lembar",
  row: "text-amount-row",
  note: "text-amount-note",
};

// The "Rp" unit stays readable (>= 12px) at every amount size
const UNIT_STYLE: Record<AmountSize, React.CSSProperties> = {
  lembar: { fontSize: "0.5em" },
  row: { fontSize: "0.75em" },
  note: { fontSize: "0.8em" },
};

interface AmountProps {
  value: number;
  size?: AmountSize;
  /** Show "+" for positive values (money in); negatives always show "−" */
  signed?: boolean;
  className?: string;
}

// Money figure: Archivo expanded, tabular, in one of three fixed sizes
export default function Amount({ value, size = "row", signed = false, className = "" }: AmountProps) {
  const sign = value < 0 ? "−" : signed && value > 0 ? "+" : "";
  return (
    <span className={`amount whitespace-nowrap ${SIZE_CLASS[size]} ${className}`}>
      {sign}
      <span className="amount-unit" style={UNIT_STYLE[size]}>
        Rp
      </span>
      {formatNumber(value)}
    </span>
  );
}
