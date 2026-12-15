import 'package:flutter/foundation.dart';

import '../models/transaction.dart';
import '../services/db_service.dart';

// Provider (state management) untuk daftar transaksi.
// Menjembatani UI dengan DbService: setiap perubahan data akan
// memanggil notifyListeners() sehingga layar yang menonton ikut diperbarui.
class TransactionProvider extends ChangeNotifier {
  final DbService _db = DbService.instance;

  List<TransactionModel> _transactions = [];
  List<TransactionModel> get transactions => _transactions;

  bool _isLoading = false;
  bool get isLoading => _isLoading;

  // ===== Ringkasan keuangan (juga dipakai dashboard nanti) =====
  double get totalIncome =>
      _transactions.where((t) => t.isIncome).fold(0.0, (sum, t) => sum + t.amount);

  double get totalExpense =>
      _transactions.where((t) => !t.isIncome).fold(0.0, (sum, t) => sum + t.amount);

  double get balance => totalIncome - totalExpense;

  // READ: muat ulang seluruh transaksi dari SQLite.
  Future<void> loadTransactions() async {
    _isLoading = true;
    notifyListeners();
    _transactions = await _db.getAllTransactions();
    _isLoading = false;
    notifyListeners();
  }

  // CREATE: mengembalikan id baris baru (dipakai chat untuk Ubah/Batalkan).
  Future<int> addTransaction(TransactionModel trx) async {
    final id = await _db.insertTransaction(trx);
    await loadTransactions();
    return id;
  }

  // UPDATE
  Future<void> updateTransaction(TransactionModel trx) async {
    await _db.updateTransaction(trx);
    await loadTransactions();
  }

  // DELETE
  Future<void> deleteTransaction(int id) async {
    await _db.deleteTransaction(id);
    await loadTransactions();
  }
}
