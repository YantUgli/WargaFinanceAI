import React from "react";
import { GUILLOCHE_WAVES, wavePath } from "@/lib/guilloche";

const VIEW_W = 400;
const VIEW_H = 22;
const WAVELENGTH = 26;

// Pre-computed once: the paths only depend on constants
const PATHS = GUILLOCHE_WAVES.map((wave) => ({
  d: wavePath(VIEW_W, VIEW_H, WAVELENGTH, wave),
  weight: wave.weight,
}));

interface GuillocheLineProps {
  /** 0..1 share of the line drawn solid */
  fill: number;
  /** 0..1 position of the target mark; omit for no mark */
  mark?: number;
  className?: string;
}

// The signature line: a faint guilloche across the field, drawn solid up to
// the current value, with a target mark. Decorative: the figure and the
// percentage next to it carry the information.
export default function GuillocheLine({ fill, mark, className = "" }: GuillocheLineProps) {
  const solid = Math.min(1, Math.max(0, fill));
  const waves = (
    <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
      {PATHS.map((p, i) => (
        <path
          key={i}
          d={p.d}
          fill="none"
          stroke="currentColor"
          strokeWidth={p.weight * 1.1}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  );

  return (
    <div aria-hidden="true" className={`relative h-[22px] ${className}`}>
      <div className="absolute inset-0 opacity-30">{waves}</div>
      <div
        className="absolute inset-0 motion-safe:transition-[clip-path] motion-safe:duration-300 motion-safe:ease-[var(--ease-out-quint)]"
        style={{ clipPath: `inset(0 ${(1 - solid) * 100}% 0 0)` }}
      >
        {waves}
      </div>
      {mark !== undefined && (
        <span
          className="absolute -top-1 -bottom-1 w-[3px] -translate-x-1/2 rounded-full bg-current"
          style={{ left: `${Math.min(1, Math.max(0, mark)) * 100}%` }}
        />
      )}
    </div>
  );
}
