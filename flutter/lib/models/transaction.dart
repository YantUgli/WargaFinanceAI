// Model data untuk satu transaksi keuangan.
// Bertugas memetakan baris tabel `transactions` di SQLite <-> objek Dart.
//
// Pemetaan field (mengikuti FLUTTER_SPEC.md):
//   id       -> id transaksi (auto-increment, null jika belum tersimpan)
//   type     -> 'income' (pemasukan) / 'expense' (pengeluaran)
//   amount   -> nominal dalam Rupiah
//   category -> kategori (penjualan, bahan_baku, dst)
//   note     -> deskripsi/catatan transaksi
//   date     -> tanggal format 'YYYY-MM-DD'
class TransactionModel {
  final int? id;
  final String type;
  final double amount;
  final String category;
  final String note;
  final String date;

  const TransactionModel({
    this.id,
    required this.type,
    required this.amount,
    required this.category,
    required this.note,
    required this.date,
  });

  // Konstanta tipe agar konsisten dan terhindar dari salah ketik
  static const String typeIncome = 'income';
  static const String typeExpense = 'expense';

  bool get isIncome => type == typeIncome;

  // Konversi objek -> Map untuk disimpan ke SQLite
  Map<String, dynamic> toMap() {
    return {
      'id': id,
      'type': type,
      'amount': amount,
      'category': category,
      'note': note,
      'date': date,
    };
  }

  // Konversi Map (hasil query) -> objek Dart
  factory TransactionModel.fromMap(Map<String, dynamic> map) {
    return TransactionModel(
      id: map['id'] as int?,
      type: map['type'] as String,
      amount: (map['amount'] as num).toDouble(),
      category: map['category'] as String,
      note: (map['note'] ?? '') as String,
      date: map['date'] as String,
    );
  }

  // Membuat salinan objek dengan sebagian field diubah (berguna saat edit)
  TransactionModel copyWith({
    int? id,
    String? type,
    double? amount,
    String? category,
    String? note,
    String? date,
  }) {
    return TransactionModel(
      id: id ?? this.id,
      type: type ?? this.type,
      amount: amount ?? this.amount,
      category: category ?? this.category,
      note: note ?? this.note,
      date: date ?? this.date,
    );
  }
}
