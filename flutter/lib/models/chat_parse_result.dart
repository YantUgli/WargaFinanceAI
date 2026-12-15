import 'categories.dart';
import 'transaction.dart';

// Hasil pemilahan teks chat menjadi data transaksi terstruktur.
// Bentuknya mengikuti respons backend Next.js (/api/chat):
// { deskripsi, nominal, tipe, kategori, tanggal, reply, source }.
// `source` ("ai" / "fallback") opsional: server lama tidak mengirimnya.
class ChatParseResult {
  final String deskripsi;
  final double nominal;
  final String tipe; // 'pemasukan' / 'pengeluaran'
  final String kategori; // penjualan, bahan_baku, dll
  final String tanggal; // 'YYYY-MM-DD'
  final String reply; // balasan ramah untuk ditampilkan di chat
  final String? source; // "ai" / "fallback" dari server; null bila tidak ada

  const ChatParseResult({
    required this.deskripsi,
    required this.nominal,
    required this.tipe,
    required this.kategori,
    required this.tanggal,
    required this.reply,
    this.source,
  });

  bool get isIncome => tipe == 'pemasukan';

  // True bila server memakai parser cadangan (Gemini tidak tersedia/gagal).
  bool get fromFallback => source == 'fallback';

  factory ChatParseResult.fromJson(Map<String, dynamic> json) {
    return ChatParseResult(
      deskripsi: (json['deskripsi'] ?? '').toString(),
      nominal: _toDouble(json['nominal']),
      tipe: (json['tipe'] ?? 'pemasukan').toString(),
      kategori: (json['kategori'] ?? 'lain_lain').toString(),
      tanggal: (json['tanggal'] ?? '').toString(),
      reply: (json['reply'] ?? '').toString(),
      source: json['source']?.toString(),
    );
  }

  static double _toDouble(dynamic v) {
    if (v is num) return v.toDouble();
    if (v is String) return double.tryParse(v) ?? 0;
    return 0;
  }

  // Konversi hasil parse -> TransactionModel siap disimpan ke SQLite.
  // Tipe & kategori divalidasi agar konsisten dengan daftar Categories.
  TransactionModel toTransaction() {
    final type = isIncome
        ? TransactionModel.typeIncome
        : TransactionModel.typeExpense;
    final validCats = isIncome ? Categories.income : Categories.expense;
    // Like the web's sanitizeDraft: a legacy "prive" expense is personal spending.
    final raw = (!isIncome && kategori == 'prive') ? 'pribadi' : kategori;
    final cat = validCats.contains(raw) ? raw : 'lain_lain';

    return TransactionModel(
      type: type,
      amount: nominal,
      category: cat,
      note: deskripsi,
      date: tanggal.isEmpty ? _todayIso() : tanggal,
    );
  }

  static String _todayIso() {
    final n = DateTime.now();
    return '${n.year.toString().padLeft(4, '0')}-${n.month.toString().padLeft(2, '0')}-${n.day.toString().padLeft(2, '0')}';
  }
}
