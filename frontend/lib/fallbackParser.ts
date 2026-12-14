import { localISODate, shiftDays } from "./period";

export interface ParsedTransaction {
  deskripsi: string;
  nominal: number;
  tipe: "pemasukan" | "pengeluaran";
  kategori: string;
  tanggal: string;
  reply: string;
}

// Verbs that always mean money leaves the till, even next to sales words
// ("beli bahan jualan", "bayar gaji")
const STRONG_EXPENSE_WORDS = [
  "beli", "belanja", "kulakan", "bayar", "biaya", "pengeluaran", "ongkos", "ongkir",
  "sewa", "kontrak", "gaji", "gajian", "upah", "honor", "cicilan", "angsuran", "pajak",
  "retribusi", "iuran",
];
// Things usually paid for; only win when no sales word is present ("laku gas 3 tabung" stays income)
const EXPENSE_WORDS = [
  "listrik", "token", "pdam", "bensin", "solar", "bbm", "gas", "elpiji", "pulsa", "kuota",
  "parkir", "servis", "transport", "pribadi", "prive", "jajan", "boncos", "rugi", "rusak",
  "hilang", "basi", "pecah", "keluar",
];
const INCOME_WORDS = [
  "laku", "terjual", "kejual", "jual", "jualan", "penjualan", "pemasukan", "omzet", "omset",
  "untung", "keuntungan", "bonus", "dapat", "dapet", "terima", "diterima", "komisi", "masuk",
];
// Capital injection: "suntik modal 2 juta", "tambah modal dari tabungan 500rb"
function isCapitalInjectionText(text: string): boolean {
  if (hasWord(text, ["suntik", "suntikan"])) return true;
  return hasWord(text, ["modal"]) && hasWord(text, ["tambah", "tambahan", "masuk", "setor", "dari"]);
}
const RAW_MATERIAL_WORDS = [
  "beras", "minyak", "gula", "bumbu", "ayam", "daging", "telur", "sayur", "tepung",
  "kulakan", "stok", "bahan",
];
const PERSONAL_WORDS = ["pribadi", "anak", "prive", "dompet", "jajan", "keluarga"];
const LOSS_WORDS = ["rugi", "boncos", "rusak", "basi", "pecah", "hilang"];

function hasWord(text: string, words: readonly string[]): boolean {
  return words.some((w) => new RegExp(`(^|[^a-z])${w}([^a-z]|$)`).test(text));
}

/** Reply used whenever no amount could be read; nothing is recorded. */
export const ASK_AMOUNT_REPLY =
  "Nominalnya belum terbaca, jadi belum saya catat. Tolong sebutkan jumlah rupiahnya, misal: *beli gas 22 ribu* atau *laku 12 porsi 240rb*.";

// Resilient fallback parser that handles typical SME Indonesian messages.
// `today` defaults to the device's local date; the server passes the owner's date.
export function fallbackLocalParser(text: string, today: string = localISODate()): ParsedTransaction {
  const normalized = text.toLowerCase().trim();

  let tipe: "pemasukan" | "pengeluaran" = "pemasukan";
  let nominal = 0;
  let kategori = "lain_lain";
  let deskripsi = text;

  // 1. Look for currency patterns first: e.g. "20 ribu", "20rb", "20k", "1,5 jt"
  // The trailing \b keeps units like "12 kg" from being read as 12 ribu.
  const suffixRegex = /(\d+(?:[.,]\d+)?)\s*(ribu|rb|k|juta|jt)\b/gi;
  const suffixMatches = [...normalized.matchAll(suffixRegex)];

  if (suffixMatches.length > 0) {
    const lastMatch = suffixMatches[suffixMatches.length - 1];
    const val = parseFloat(lastMatch[1].replace(/,/g, "."));
    const unit = lastMatch[2].toLowerCase();
    if (unit === "juta" || unit === "jt") {
      nominal = val * 1000000;
    } else {
      nominal = val * 1000;
    }
  } else {
    // 2. Look for plain numbers
    // Remove periods used as thousand separators, e.g. 20.000 -> 20000
    const cleanedTextForNums = normalized.replace(/\.(\d{3})\b/g, "$1");
    const plainNums = cleanedTextForNums.match(/\d+/g);
    if (plainNums && plainNums.length > 0) {
      if (plainNums.length === 1) {
        nominal = parseInt(plainNums[0], 10);
      } else {
        // Multiple numbers: e.g. "laku 12 porsi 20000". We take the larger/maximum number
        // since pricing is almost always larger than any unit quantity (like 12).
        const parsedNums = plainNums.map(n => parseInt(n, 10));
        nominal = Math.max(...parsedNums);
      }
    }
  }
  nominal = Number.isFinite(nominal) ? Math.round(nominal) : 0;

  // Tipe & Category heuristic
  const hasStrongExpense = hasWord(normalized, STRONG_EXPENSE_WORDS);
  const hasIncome = hasWord(normalized, INCOME_WORDS);
  const hasExpense = hasStrongExpense || hasWord(normalized, EXPENSE_WORDS);

  if (!hasStrongExpense && isCapitalInjectionText(normalized)) {
    tipe = "pemasukan";
    kategori = "modal_masuk";
  } else if (hasStrongExpense || (hasExpense && !hasIncome)) {
    tipe = "pengeluaran";
    if (hasWord(normalized, RAW_MATERIAL_WORDS)) {
      kategori = "bahan_baku";
    } else if (hasWord(normalized, PERSONAL_WORDS) || normalized.includes("pake sendiri")) {
      kategori = "pribadi";
    } else if (hasWord(normalized, LOSS_WORDS)) {
      kategori = "kerugian";
    } else {
      kategori = "operasional";
    }
  } else {
    tipe = "pemasukan";
    if (hasWord(normalized, ["untung", "bonus", "keuntungan"])) {
      kategori = "keuntungan";
    } else {
      kategori = "penjualan"; // Default representing sales income
    }
  }

  // Capitalize first letter of description
  deskripsi = text.charAt(0).toUpperCase() + text.slice(1);

  // Local calendar dates, so an entry typed at 06:00 WIB is not filed under yesterday
  let tanggal = today;
  if (normalized.includes("kemarin lusa")) {
    tanggal = shiftDays(today, -2);
  } else if (normalized.includes("kemarin")) {
    tanggal = shiftDays(today, -1);
  } else if (normalized.includes("2 hari lalu") || normalized.includes("2 hari yang lalu")) {
    tanggal = shiftDays(today, -2);
  }

  const formattedNominal = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(nominal);

  let reply = "";
  if (nominal <= 0) {
    reply = ASK_AMOUNT_REPLY;
  } else if (tipe === "pemasukan" && kategori === "modal_masuk") {
    reply = `Suntikan modal sebesar *${formattedNominal}* dicatat terpisah, tidak dihitung sebagai keuntungan jualan.`;
  } else if (tipe === "pemasukan") {
    reply = `Mantap jiwa! Penjualan sebesar *${formattedNominal}* berhasil dicatatkan. Semoga jualan Anda makin laris manis dan keuntungan berkali-kali lipat!`;
  } else {
    if (kategori === "kerugian") {
      reply = `Catatan kerugian/kerusakan sebesar *${formattedNominal}* telah dicatat. Jangan berkecil hati, tetap semangat dan evaluasi operasional ya!`;
    } else if (kategori === "pribadi") {
      reply = `Pengeluaran pribadi sebesar *${formattedNominal}* dicatakan. Ingat sisihkan gaji bulanan dan jaga modal kas tetap aman!`;
    } else {
      reply = `Biaya pengeluaran sebesar *${formattedNominal}* berhasil diproses untuk kategori *${kategori === "bahan_baku" ? "stok belanja" : "operasional"}*. Selalu hemat pangkal kaya!`;
    }
  }

  return {
    deskripsi,
    nominal,
    tipe,
    kategori,
    tanggal,
    reply
  };
}
