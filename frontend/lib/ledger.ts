export type TxType = "pemasukan" | "pengeluaran";

export interface LedgerEntry {
  id: string;
  deskripsi: string;
  nominal: number;
  tipe: TxType;
  kategori: string;
  tanggal: string;
}

// Human-readable labels for every category key the app stores
export const CATEGORY_LABELS: Record<string, string> = {
  penjualan: "Penjualan Barang",
  keuntungan: "Keuntungan Tambahan",
  modal_masuk: "Suntikan Dana Modal",
  prive: "Ambil Pribadi (Prive)",
  bahan_baku: "Bahan Baku Kulakan",
  operasional: "Biaya Operasional",
  pribadi: "Pengeluaran Pribadi",
  kerugian: "Kerugian Barang",
  lain_lain: "Lain-Lain Usaha",
};

export const INCOME_CATEGORIES = ["penjualan", "keuntungan", "modal_masuk", "lain_lain"] as const;
export const EXPENSE_CATEGORIES = ["bahan_baku", "operasional", "pribadi", "kerugian", "lain_lain"] as const;

export function categoryLabel(kategori: string): string {
  return CATEGORY_LABELS[kategori] || kategori;
}

export function categoriesFor(tipe: TxType): readonly string[] {
  return tipe === "pemasukan" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}

// Capital injected by the owner: cash in, but never business income
export function isCapitalInjection(tx: Pick<LedgerEntry, "tipe" | "kategori">): boolean {
  return tx.tipe === "pemasukan" && tx.kategori === "modal_masuk";
}

// Owner's personal withdrawal (prive): cash out, but never a business cost
export function isPersonalWithdrawal(tx: Pick<LedgerEntry, "tipe" | "kategori">): boolean {
  return tx.tipe === "pengeluaran" && (tx.kategori === "pribadi" || tx.kategori === "prive");
}

export interface LedgerTotals {
  /** Business income (excludes capital injections) */
  pemasukan: number;
  /** Business expenses (excludes personal withdrawals) */
  pengeluaran: number;
  /** pemasukan - pengeluaran */
  untungBersih: number;
  modalMasuk: number;
  prive: number;
  /** Raw cash movement, including capital and prive */
  kasMasuk: number;
  kasKeluar: number;
}

export function computeTotals(transactions: readonly LedgerEntry[]): LedgerTotals {
  const totals: LedgerTotals = {
    pemasukan: 0,
    pengeluaran: 0,
    untungBersih: 0,
    modalMasuk: 0,
    prive: 0,
    kasMasuk: 0,
    kasKeluar: 0,
  };
  for (const tx of transactions) {
    if (tx.tipe === "pemasukan") {
      totals.kasMasuk += tx.nominal;
      if (isCapitalInjection(tx)) totals.modalMasuk += tx.nominal;
      else totals.pemasukan += tx.nominal;
    } else {
      totals.kasKeluar += tx.nominal;
      if (isPersonalWithdrawal(tx)) totals.prive += tx.nominal;
      else totals.pengeluaran += tx.nominal;
    }
  }
  totals.untungBersih = totals.pemasukan - totals.pengeluaran;
  return totals;
}

// Repairs records written by older versions: capital injections were stored
// as income with the "prive" key, which made them look like withdrawals.
export function normalizeEntry<T extends LedgerEntry>(tx: T): T {
  if (tx.tipe === "pemasukan" && tx.kategori === "prive") {
    return { ...tx, kategori: "modal_masuk" };
  }
  return tx;
}

// Coerces an untrusted parse result (AI or fallback) into a safe transaction draft
export function sanitizeDraft(input: {
  deskripsi?: unknown;
  nominal?: unknown;
  tipe?: unknown;
  kategori?: unknown;
}): { deskripsi: string; nominal: number; tipe: TxType; kategori: string } {
  const tipe: TxType = input.tipe === "pengeluaran" ? "pengeluaran" : "pemasukan";
  const rawNominal = typeof input.nominal === "string" ? Number(input.nominal.replace(/\D/g, "")) : Number(input.nominal);
  const nominal = Number.isFinite(rawNominal) ? Math.round(rawNominal) : 0;
  const allowed = categoriesFor(tipe);
  let rawKategori = typeof input.kategori === "string" ? input.kategori : "";
  if (tipe === "pengeluaran" && rawKategori === "prive") rawKategori = "pribadi";
  const kategori = allowed.includes(rawKategori) ? rawKategori : "lain_lain";
  const deskripsi = typeof input.deskripsi === "string" && input.deskripsi.trim() ? input.deskripsi.trim() : "Transaksi";
  return { deskripsi, nominal, tipe, kategori };
}
