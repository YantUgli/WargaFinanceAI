// Guilloche line: a few sine waves with offset phases, drawn as plain
// polylines. The same math ports directly to a Flutter CustomPainter
// (Path.moveTo/lineTo over x with y = mid + amp * sin(2*pi*x/wavelength + phase)).

export interface WaveSpec {
  amplitude: number;
  phase: number;
  /** relative stroke weight, 1 = full */
  weight: number;
}

export const GUILLOCHE_WAVES: readonly WaveSpec[] = [
  { amplitude: 1, phase: 0, weight: 1 },
  { amplitude: 1, phase: Math.PI, weight: 1 },
  { amplitude: 0.62, phase: Math.PI / 2, weight: 0.6 },
  { amplitude: 0.62, phase: (3 * Math.PI) / 2, weight: 0.6 },
];

/** SVG path data for one sine wave across `width`, centred in `height`. */
export function wavePath(width: number, height: number, wavelength: number, wave: WaveSpec, step = 2): string {
  const mid = height / 2;
  const amp = (height / 2 - 1) * wave.amplitude;
  const points: string[] = [];
  for (let x = 0; x <= width + 0.001; x += step) {
    const y = mid + amp * Math.sin((2 * Math.PI * x) / wavelength + wave.phase);
    points.push(`${x === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(2)}`);
  }
  return points.join("");
}
