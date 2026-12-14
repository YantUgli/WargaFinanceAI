import React from "react";
import Amount from "./Amount";
import GuillocheLine from "./GuillocheLine";
import { formatRupiah } from "@/lib/format";
import { targetRatio } from "@/lib/period";

interface LembarProps {
  /** e.g. "Untung hari ini" */
  label: string;
  untung: number;
  /** Target for the same period; null hides the target line */
  target: number | null;
  /** Caption under the figure when there is no target to compare with */
  noTargetNote?: string;
  headingLevel?: "h1" | "h2" | "h3";
  id?: string;
  /** Short note on the label row, e.g. "Data contoh" for the demo account */
  note?: string;
}

// Signature: the period's profit on a banknote-sized denomination field,
// with a guilloche line that fills toward the target mark.
export default function LembarHariIni({
  label,
  untung,
  target,
  noTargetNote,
  headingLevel = "h2",
  id,
  note,
}: LembarProps) {
  const Heading = headingLevel;
  const ratio = targetRatio(untung, target);
  // Leave room past the mark so an over-target day still reads as "beyond"
  const scaleMax = target ? Math.max(target * 1.25, Math.max(0, untung)) : 1;
  const fill = target ? Math.max(0, untung) / scaleMax : 0;
  const mark = target ? target / scaleMax : undefined;
  const percent = Math.round(ratio * 100);

  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <Heading id={id} className="text-base font-semibold text-on-accent-muted">
          {label}
        </Heading>
        {note && <span className="text-sm text-on-accent-muted lg:hidden">{note}</span>}
      </div>
      <p className="leading-none">
        <Amount value={untung} size="lembar" />
      </p>
      {target ? (
        <p className="flex items-baseline justify-between gap-3 text-sm text-on-accent-muted">
          <span>
            {ratio >= 1 ? "Tembus target " : "dari target "}
            {formatRupiah(target)}
          </span>
          <span className="amount text-amount-note text-on-accent">{percent}%</span>
        </p>
      ) : (
        noTargetNote && <p className="text-sm text-on-accent-muted">{noTargetNote}</p>
      )}
      <GuillocheLine fill={fill} mark={mark} className="mt-1 text-on-accent" />
    </section>
  );
}
