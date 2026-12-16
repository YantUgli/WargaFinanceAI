/**
 * Must match the "Jenis usaha" `<select>` options in `frontend/app/register/page.tsx`.
 */
export const BUSINESS_SEGMENTS = [
  "Makanan & Minuman (Kuliner)",
  "Toko Ritel & Kelontong",
  "Jasa Mikro (Laundry/Jahit)",
  "Lainnya/Kreatif Nusantara",
] as const;

export type BusinessSegment = (typeof BUSINESS_SEGMENTS)[number];
