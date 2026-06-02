import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const { message, history } = await request.json();

    if (!message) {
      return NextResponse.json({ error: "Pesan tidak boleh kosong" }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    // LOCAL ALGORITHMIC PARSER FALLBACK
    // If the API key is missing, or for fast resilient response, we parse simple text formats 
    // to keep the app functional, and mention setting up keys in a non-disruptive way.
    if (!apiKey) {
      const parsed = fallbackLocalParser(message);
      return NextResponse.json({
        ...parsed,
        reply: `${parsed.reply} (Catatan: Sambungkan GEMINI_API_KEY di Settings > Secrets untuk analisis AI penuh yang lebih akurat!)`
      });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const todayDate = new Date().toISOString().split("T")[0]; // e.g. "2026-05-26"

      const systemPrompt = `Anda adalah asisten keuangan pintar bernama 'WargaFinance AI' khusus untuk UMKM Indonesia.
Tugas Anda adalah memilah laporan transaksi kas dalam bahasa percakapan sehari-hari menjadi format terstruktur JSON.

Pedoman Istilah & Bahasa:
- Gunakan bahasa yang mudah dipahami orang awam. Hindari jargon akuntansi formal.
- Ganti "laba" atau "margin" dengan "keuntungan".
- Ganti "omset" atau "debit" dengan "penjualan" atau "pemasukan".
- Ganti "beban" atau "kredit" dengan "pengeluaran" atau "biaya".
- Ganti "prive" dengan "pribadi" atau "pengeluaran pribadi".
- Ganti "jurnal" dengan "catatan".

PENTING untuk Pemilahan Angka & Unit:
- Jika pengguna menulis kata berurutan dengan jumlah unit dan nominal (Contoh: "laku 12 porsi 20000", "terjual 12, 20 ribu", atau "kejual 12 porsi 20k"), Anda harus mengerti bahwa nominal transaksi aslinya adalah Rp 20.000 (angka harga rupiah yang ditaruh terakhir atau dikombinasikan dengan satuan k/ribu). Angka "12" hanyalah jumlah unit jualan, BUKAN nominal harga. Jadi "nominal" haruslah 20000.

PENTING untuk Tanggal / Hari Server:
- Tanggal hari ini (server) adalah: ${todayDate}.
- Jika di dalam percakapan user menyebut hari/waktu relatif (contoh: "kemarin", "kemarin lusa", "2 hari yang lalu", atau tanggal mutlak seperti "tanggal 21"), Anda HARUS mengonversinya menjadi tanggal sesungguhnya dengan format "YYYY-MM-DD".
- Jika TIDAK ada keterangan waktu khusus dalam pesan user, maka secara otomatis isi "tanggal" berdasarkan hari ini yaitu: "${todayDate}".

Aturan Pemilahan Fields:
1. "tipe": "pemasukan" jika kas masuk (penjualan, untung, penerimaan lain). "pengeluaran" jika kas keluar (beli bahan baku, biaya operasional, belanja kemasan, kerugian barang rusak, pengeluaran pribadi).
2. "nominal": Selidiki harga kotor/bersih yang diucapkan asli dalam rupiah. Ekstrak sebagai angka bulat murni (Contoh: "20 ribu" -> 20000, "20k" -> 20000, "25rb" -> 25000, "50.000" -> 50000).
3. "kategori": 
   - Untuk tipe "pemasukan" pilih salah satu dari: "penjualan", "keuntungan", "lain_lain".
   - Untuk tipe "pengeluaran" pilih salah satu dari: "bahan_baku" (belanja stok/kulakan), "operasional" (biaya gas, listrik, transportasi, sewa, kemasan), "pribadi" (konsumsi sendiri/prive), "kerugian" (bahan busuk, barang rusak, kerusakan toko), "lain_lain".
4. "deskripsi": Rangkum isi transaksi secara santai tapi jelas (Contoh: "Penjualan 12 porsi" atau "Beli gas operasional").
5. "tanggal": Tanggal transaksi dalam format "YYYY-MM-DD" yang berhasil dianalisis (contoh: "${todayDate}").
6. "reply": Ketik balasan singkat, ramah, dan memotivasi dalam bahasa santai sehari-hari Bahasa Indonesia, tekankan keberhasilan pencatatan menggunakan emoji bersahabat. Gunakan istilah "keuntungan", "penjualan", "kerugian", dll. Jangan pakai kata "beban" atau "laba".

PENTING: Keluaran wajib HANYA berupa objek JSON valid dan bersih. Jangan sisipkan teks ataupun coretan markdown \`\`\`json diluar JSON tersebut.
Format JSON yang diharapkan:
{
  "deskripsi": "Deskripsi transaksi",
  "nominal": 20050,
  "tipe": "pemasukan",
  "kategori": "penjualan",
  "tanggal": "YYYY-MM-DD",
  "reply": "Pesan balasan ramah Anda"
}`;

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-lite",
        contents: [
          { role: "user", parts: [{ text: `${systemPrompt}\n\nLaporan transaksi saat ini: "${message}"` }] }
        ],
      });

      const responseText = response.text || "";
      const cleaned = responseText.replace(/```json/gi, "").replace(/```/gi, "").trim();
      
      try {
        const result = JSON.parse(cleaned);
        return NextResponse.json(result);
      } catch (parseErr) {
        console.error("JSON parse failed. Raw text:", responseText);
        // Fallback to local parser inside response if Gemini output is messy
        const parsed = fallbackLocalParser(message);
        return NextResponse.json({
          ...parsed,
          reply: `Berhasil dicatat! ${parsed.reply}`
        });
      }

    } catch (apiErr: any) {
      const errStr = String(apiErr?.message || apiErr);
      if (errStr.includes("leaked") || errStr.includes("PERMISSION_DENIED") || errStr.includes("403")) {
        console.warn("WargaFinance AI Warning: Pembatasan rute API terdeteksi (leaked/403). Mengaktifkan mesin pemilah cerdas lokal offline.");
      } else {
        console.warn("WargaFinance AI Info: Transisi mesin cerdas lokal offline.", apiErr?.message || apiErr);
      }
      const parsed = fallbackLocalParser(message);
      return NextResponse.json({
        ...parsed,
        reply: `${parsed.reply}`
      });
    }

  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Internal Server Error" }, { status: 500 });
  }
}

// Resilient fallback parser that handles typical SME Indonesian messages
function fallbackLocalParser(text: string) {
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
