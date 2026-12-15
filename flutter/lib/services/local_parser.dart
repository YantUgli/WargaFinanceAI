import '../models/chat_parse_result.dart';
import '../utils/formatter.dart';

// Parser lokal (offline) — port dari `fallbackLocalParser` di
// frontend/lib/fallbackParser.ts. Web adalah acuannya; kedua parser dijaga
// sama lewat fixtures/parser-cases.json (test/parser_fixtures_test.dart).
// Dipakai saat aplikasi gagal menghubungi server, agar tetap bisa mencatat
// transaksi dari teks bahasa sehari-hari tanpa internet.
class LocalParser {
  // Kata kerja yang selalu berarti uang keluar, bahkan di dekat kata jualan
  // ("beli bahan jualan", "bayar gaji").
  static const _strongExpenseWords = [
    'beli', 'belanja', 'kulakan', 'bayar', 'biaya', 'pengeluaran', 'ongkos',
    'ongkir', 'sewa', 'kontrak', 'gaji', 'gajian', 'upah', 'honor', 'cicilan',
    'angsuran', 'pajak', 'retribusi', 'iuran',
  ];
  // Biasanya dibayar; hanya menang bila tidak ada kata jualan
  // ("laku gas 3 tabung" tetap pemasukan).
  static const _expenseWords = [
    'listrik', 'token', 'pdam', 'bensin', 'solar', 'bbm', 'gas', 'elpiji',
    'pulsa', 'kuota', 'parkir', 'servis', 'transport', 'pribadi', 'prive',
    'jajan', 'boncos', 'rugi', 'rusak', 'hilang', 'basi', 'pecah', 'keluar',
  ];
  static const _incomeWords = [
    'laku', 'terjual', 'kejual', 'jual', 'jualan', 'penjualan', 'pemasukan',
    'omzet', 'omset', 'untung', 'keuntungan', 'bonus', 'dapat', 'dapet',
    'terima', 'diterima', 'komisi', 'masuk',
  ];
  static const _rawMaterialWords = [
    'beras', 'minyak', 'gula', 'bumbu', 'ayam', 'daging', 'telur', 'sayur',
    'tepung', 'kulakan', 'stok', 'bahan',
  ];
  static const _personalWords = [
    'pribadi', 'anak', 'prive', 'dompet', 'jajan', 'keluarga',
  ];
  static const _lossWords = ['rugi', 'boncos', 'rusak', 'basi', 'pecah', 'hilang'];

  // Cocok hanya sebagai kata utuh (bukan potongan kata).
  static bool _hasWord(String text, List<String> words) => words.any(
    (w) => RegExp('(^|[^a-z])$w([^a-z]|\$)').hasMatch(text),
  );

  // Suntikan modal: "suntik modal 2 juta", "tambah modal dari tabungan 500rb".
  static bool _isCapitalInjection(String text) {
    if (_hasWord(text, ['suntik', 'suntikan'])) return true;
    return _hasWord(text, ['modal']) &&
        _hasWord(text, ['tambah', 'tambahan', 'masuk', 'setor', 'dari']);
  }

  // `today` (YYYY-MM-DD) opsional; default tanggal lokal perangkat.
  static ChatParseResult parse(String text, {String? today}) {
    final normalized = text.toLowerCase().trim();

    String tipe = 'pemasukan';
    double nominal = 0;
    String kategori = 'lain_lain';

    // 1. Pola mata uang dengan satuan: "20 ribu", "20rb", "20k", "1,5 jt".
    // \b di akhir mencegah satuan seperti "12 kg" terbaca 12 ribu.
    final suffixRegex = RegExp(
      r'(\d+(?:[.,]\d+)?)\s*(ribu|rb|k|juta|jt)\b',
      caseSensitive: false,
    );
    final suffixMatches = suffixRegex.allMatches(normalized).toList();

    if (suffixMatches.isNotEmpty) {
      final last = suffixMatches.last;
      final val = double.tryParse(last.group(1)!.replaceAll(',', '.')) ?? 0;
      final unit = last.group(2)!.toLowerCase();
      nominal = (unit == 'juta' || unit == 'jt') ? val * 1000000 : val * 1000;
    } else {
      // 2. Angka biasa; buang titik pemisah ribuan: "20.000" -> "20000".
      final cleaned = normalized.replaceAllMapped(
        RegExp(r'\.(\d{3})\b'),
        (m) => m.group(1)!,
      );
      final plain = RegExp(r'\d+')
          .allMatches(cleaned)
          .map((m) => int.tryParse(m.group(0)!) ?? 0)
          .toList();
      if (plain.isNotEmpty) {
        // Beberapa angka (mis. "12 porsi 20000"): ambil yang terbesar karena
        // harga hampir selalu lebih besar daripada jumlah unit.
        nominal = plain.reduce((a, b) => a > b ? a : b).toDouble();
      }
    }
    nominal = nominal.isFinite ? nominal.roundToDouble() : 0.0;

    // Heuristik tipe & kategori berdasarkan kata kunci utuh.
    final hasStrongExpense = _hasWord(normalized, _strongExpenseWords);
    final hasIncome = _hasWord(normalized, _incomeWords);
    final hasExpense =
        hasStrongExpense || _hasWord(normalized, _expenseWords);

    if (!hasStrongExpense && _isCapitalInjection(normalized)) {
      tipe = 'pemasukan';
      kategori = 'modal_masuk';
    } else if (hasStrongExpense || (hasExpense && !hasIncome)) {
      tipe = 'pengeluaran';
      if (_hasWord(normalized, _rawMaterialWords)) {
        kategori = 'bahan_baku';
      } else if (_hasWord(normalized, _personalWords) ||
          normalized.contains('pake sendiri')) {
        kategori = 'pribadi';
      } else if (_hasWord(normalized, _lossWords)) {
        kategori = 'kerugian';
      } else {
        kategori = 'operasional';
      }
    } else {
      tipe = 'pemasukan';
      kategori = _hasWord(normalized, ['untung', 'bonus', 'keuntungan'])
          ? 'keuntungan'
          : 'penjualan';
    }

    // Deskripsi: kapitalkan huruf pertama dari teks asli.
    final deskripsi =
        text.isEmpty ? text : (text[0].toUpperCase() + text.substring(1));

    // Tanggal relatif sederhana (kalender lokal, bukan UTC).
    final base = today ?? _iso(DateTime.now());
    String tanggal = base;
    if (normalized.contains('kemarin lusa')) {
      tanggal = _shiftDays(base, -2);
    } else if (normalized.contains('kemarin')) {
      tanggal = _shiftDays(base, -1);
    } else if (normalized.contains('2 hari lalu') ||
        normalized.contains('2 hari yang lalu')) {
      tanggal = _shiftDays(base, -2);
    }

    final formatted = Formatter.rupiah(nominal);
    String reply;
    if (tipe == 'pemasukan' && kategori == 'modal_masuk') {
      reply =
          '💵 Suntikan modal sebesar $formatted dicatat terpisah, tidak dihitung sebagai keuntungan jualan.';
    } else if (tipe == 'pemasukan') {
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

  // Geser tanggal YYYY-MM-DD lewat UTC agar tidak terpengaruh DST/zona waktu.
  static String _shiftDays(String iso, int days) {
    final d = DateTime.parse('${iso}T00:00:00Z').add(Duration(days: days));
    return _iso(d);
  }

  static String _iso(DateTime d) =>
      '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
}
