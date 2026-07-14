import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { fallbackLocalParser } from "@/lib/fallbackParser";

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
