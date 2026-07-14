import '../models/chat_parse_result.dart';
import '../utils/formatter.dart';

// Parser lokal (offline) — port ringan dari `fallbackLocalParser` di backend.
// Dipakai saat aplikasi gagal menghubungi server, agar tetap bisa mencatat
// transaksi dari teks bahasa sehari-hari tanpa internet.
class LocalParser {
  static ChatParseResult parse(String text) {
    final normalized = text.toLowerCase().trim();

    String tipe = 'pemasukan';
    double nominal = 0;
    String kategori = 'lain_lain';

    // 1. Pola mata uang dengan satuan: "20 ribu", "20rb", "20k", "2 juta", "2jt".
    final suffixRegex = RegExp(
      r'(\d+(?:\.\d+)?)\s*(ribu|rb|k|juta|jt)',
      caseSensitive: false,
    );
    final suffixMatches = suffixRegex.allMatches(normalized).toList();

    if (suffixMatches.isNotEmpty) {
      final last = suffixMatches.last;
      final val = double.tryParse(last.group(1)!.replaceAll(',', '.')) ?? 0;
      final unit = last.group(0)!.toLowerCase();
      if (unit.contains('juta') || unit.contains('jt')) {
        nominal = val * 1000000;
      } else {
        nominal = val * 1000;
      }
    } else {
      // 2. Angka biasa; buang titik pemisah ribuan: "20.000" -> "20000".
      final cleaned = normalized.replaceAllMapped(
        RegExp(r'\.(\d{3})\b'),
        (m) => m.group(1)!,
      );
      final plain = RegExp(r'\d+')
          .allMatches(cleaned)
          .map((m) => int.parse(m.group(0)!))
          .toList();
      if (plain.isNotEmpty) {
        // Jika ada beberapa angka (mis. "12 porsi 20000"), ambil yang terbesar
        // karena harga hampir selalu lebih besar daripada jumlah unit.
        nominal = plain.length == 1
            ? plain.first.toDouble()
            : plain.reduce((a, b) => a > b ? a : b).toDouble();
      }
    }

    // Heuristik tipe & kategori berdasarkan kata kunci.
    const expenseKeywords = [
      'beli', 'belanja', 'kulakan', 'bayar', 'pengeluaran', 'ongkos',
      'sewa', 'bensin', 'pribadi', 'prive', 'boncos', 'rugi', 'rusak', 'hilang',
    ];

    if (expenseKeywords.any(normalized.contains)) {
      tipe = 'pengeluaran';
      if (['beras', 'minyak', 'gula', 'bumbu', 'ayam', 'kulakan']
          .any(normalized.contains)) {
        kategori = 'bahan_baku';
      } else if (['pribadi', 'anak', 'prive', 'dompet', 'jajan', 'pake sendiri']
          .any(normalized.contains)) {
        kategori = 'pribadi';
      } else if (['rugi', 'rusak', 'basi', 'pecah'].any(normalized.contains)) {
        kategori = 'kerugian';
      } else {
        kategori = 'operasional';
      }
    } else {
      tipe = 'pemasukan';
      if (['untung', 'bonus', 'keuntungan'].any(normalized.contains)) {
        kategori = 'keuntungan';
      } else {
        kategori = 'penjualan';
      }
    }

    // Deskripsi: kapitalkan huruf pertama dari teks asli.
    final deskripsi =
        text.isEmpty ? text : (text[0].toUpperCase() + text.substring(1));

    // Tanggal relatif sederhana.
    String tanggal = _iso(DateTime.now());
    if (normalized.contains('kemarin lusa')) {
      tanggal = _iso(DateTime.now().subtract(const Duration(days: 2)));
    } else if (normalized.contains('kemarin')) {
      tanggal = _iso(DateTime.now().subtract(const Duration(days: 1)));
    } else if (normalized.contains('2 hari lalu') ||
        normalized.contains('2 hari yang lalu')) {
      tanggal = _iso(DateTime.now().subtract(const Duration(days: 2)));
    }

    final formatted = Formatter.rupiah(nominal);
    String reply;
    if (tipe == 'pemasukan') {
      reply =
          '💵 Mantap jiwa! Penjualan sebesar $formatted berhasil dicatat. Semoga jualan makin laris manis!';
    } else if (kategori == 'kerugian') {
      reply =
          '⚠️ Kerugian sebesar $formatted dicatat. Jangan berkecil hati, tetap semangat dan evaluasi ya!';
    } else if (kategori == 'pribadi') {
      reply =
          '💸 Pengeluaran pribadi sebesar $formatted dicatat. Ingat jaga modal kas tetap aman!';
    } else {
      reply =
          '💸 Pengeluaran sebesar $formatted berhasil dicatat. Selalu hemat pangkal kaya!';
    }

    return ChatParseResult(
      deskripsi: deskripsi,
      nominal: nominal,
      tipe: tipe,
      kategori: kategori,
      tanggal: tanggal,
      reply: reply,
    );
  }

  static String _iso(DateTime d) =>
      '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
}
