// Display formatting shared by every tab (id-ID).

const numberFormat = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

/** "240.000" (no currency, no sign) */
export function formatNumber(value: number): string {
  return numberFormat.format(Math.round(Math.abs(value)));
}

/** "Rp 240.000", or "−Rp 15.000" for negatives */
export function formatRupiah(value: number): string {
  return `${value < 0 ? "−" : ""}Rp ${formatNumber(value)}`;
}

/** Digits typed by the owner, shown with thousand dots while typing ("350000" -> "350.000") */
export function formatTypedAmount(digits: string): string {
  const clean = digits.replace(/\D/g, "");
  return clean ? numberFormat.format(Number(clean)) : "";
}

const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const MONTHS = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

function parseISO(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** "Senin, 14 Desember 2026" */
export function formatIndoDate(iso: string): string {
  const d = parseISO(iso);
  if (!d) return iso;
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "Senin, 14 Des" */
export function formatShortDate(iso: string): string {
  const d = parseISO(iso);
  if (!d) return iso;
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
}
