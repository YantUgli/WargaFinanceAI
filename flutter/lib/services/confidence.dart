import '../models/transaction.dart';

// Aturan "cek dulu": hasil baca chat yang kurang yakin tidak langsung masuk
// buku kas, tapi tampil sebagai draf sampai pengguna menekan "Simpan".
// Fungsi di sini murni (tanpa Flutter/SQLite) supaya mudah diuji.

enum DraftReason {
  offline, // dibaca parser cadangan (tanpa AI)
  outlier, // nominal jauh lebih besar dari biasanya
}

// Nominal dianggap mencolok bila lebih dari 10x median nominal biasa.
const double outlierFactor = 10;
// Penilaian hanya dilakukan bila sudah ada minimal 5 catatan sejenis.
const int outlierMinEntries = 5;

double median(List<double> values) {
  if (values.isEmpty) return 0;
  final sorted = [...values]..sort();
  final mid = sorted.length ~/ 2;
  return sorted.length.isOdd ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

// True bila [amount] lebih dari 10x median nominal catatan [existing] yang
// bertipe sama ([type]: income/expense), dan ada minimal 5 catatan sejenis.
bool isAmountOutlier(
  double amount,
  String type,
  List<TransactionModel> existing,
) {
  final amounts = existing
      .where((t) => t.type == type && t.amount > 0)
      .map((t) => t.amount)
      .toList();
  if (amounts.length < outlierMinEntries) return false;
  return amount > outlierFactor * median(amounts);
}

// Null = simpan langsung. Selain itu = alasan harus dicek dulu.
// [fromFallback] true bila hasil dari parser lokal (offline) atau server
// melaporkan source == "fallback".
DraftReason? draftReason({
  required bool fromFallback,
  required double amount,
  required String type,
  required List<TransactionModel> existing,
}) {
  if (fromFallback) return DraftReason.offline;
  if (isAmountOutlier(amount, type, existing)) return DraftReason.outlier;
  return null;
}
