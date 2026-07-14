export interface ParsedTransaction {
  deskripsi: string;
  nominal: number;
  tipe: "pemasukan" | "pengeluaran";
  kategori: string;
  tanggal: string;
  reply: string;
}

// Resilient fallback parser that handles typical SME Indonesian messages
export function fallbackLocalParser(text: string): ParsedTransaction {
  const normalized = text.toLowerCase().trim();

  let tipe: "pemasukan" | "pengeluaran" = "pemasukan";
  let nominal = 0;
  let kategori = "lain_lain";
  let deskripsi = text;

  // 1. Look for currency patterns first: e.g. "20 ribu", "20rb", "20k"
  const suffixRegex = /(\d+(?:\.\d+)?)\s*(?:ribu|rb|k|juta|jt)/gi;
  const suffixMatches = [...normalized.matchAll(suffixRegex)];

  if (suffixMatches.length > 0) {
    const lastMatch = suffixMatches[suffixMatches.length - 1];
    const val = parseFloat(lastMatch[1].replace(/,/g, "."));
    const unit = lastMatch[0].toLowerCase();
    if (unit.includes("juta") || unit.includes("jt")) {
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

  // Tipe & Category heuristic
  if (
    normalized.includes("beli") ||
    normalized.includes("belanja") ||
    normalized.includes("kulakan") ||
    normalized.includes("bayar") ||
    normalized.includes("pengeluaran") ||
    normalized.includes("ongkos") ||
    normalized.includes("sewa") ||
    normalized.includes("bensin") ||
    normalized.includes("pribadi") ||
    normalized.includes("prive") ||
    normalized.includes("boncos") ||
    normalized.includes("rugi") ||
    normalized.includes("rusak") ||
    normalized.includes("hilang")
  ) {
    tipe = "pengeluaran";
    if (normalized.includes("beras") || normalized.includes("minyak") || normalized.includes("gula") || normalized.includes("bumbu") || normalized.includes("ayam") || normalized.includes("kulakan")) {
      kategori = "bahan_baku";
    } else if (normalized.includes("pribadi") || normalized.includes("anak") || normalized.includes("prive") || normalized.includes("dompet") || normalized.includes("jajan") || normalized.includes("pake sendiri")) {
      kategori = "pribadi";
    } else if (normalized.includes("rugi") || normalized.includes("rusak") || normalized.includes("basi") || normalized.includes("pecah")) {
      kategori = "kerugian";
    } else {
      kategori = "operasional";
    }
  } else {
    tipe = "pemasukan";
    if (normalized.includes("untung") || normalized.includes("bonus") || normalized.includes("keuntungan")) {
      kategori = "keuntungan";
    } else {
      kategori = "penjualan"; // Default representing sales income
    }
  }

  // Capitalize first letter of description
  deskripsi = text.charAt(0).toUpperCase() + text.slice(1);

  let tanggal = new Date().toISOString().split("T")[0];
  if (normalized.includes("kemarin lusa")) {
    tanggal = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  } else if (normalized.includes("kemarin")) {
    tanggal = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  } else if (normalized.includes("2 hari lalu") || normalized.includes("2 hari yang lalu")) {
    tanggal = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  }

  const formattedNominal = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(nominal);

  let reply = "";
  if (tipe === "pemasukan") {
    reply = `💵 Mantap jiwa! Penjualan sebesar *${formattedNominal}* berhasil dicatatkan. Semoga jualan Anda makin laris manis dan keuntungan berkali-kali lipat!`;
  } else {
    if (kategori === "kerugian") {
      reply = `⚠️ Catatan kerugian/kerusakan sebesar *${formattedNominal}* telah dicatat. Jangan berkecil hati, tetap semangat dan evaluasi operasional ya!`;
    } else if (kategori === "pribadi") {
      reply = `💸 Pengeluaran pribadi sebesar *${formattedNominal}* dicatakan. Ingat sisihkan gaji bulanan dan jaga modal kas tetap aman!`;
    } else {
      reply = `💸 Biaya pengeluaran sebesar *${formattedNominal}* berhasil diproses untuk kategori *${kategori === "bahan_baku" ? "stok belanja" : "operasional"}*. Selalu hemat pangkal kaya!`;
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
