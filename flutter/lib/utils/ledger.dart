import '../models/transaction.dart';

// Pure ledger math, mirroring computeTotals in frontend/lib/ledger.ts.
// Capital injection (modal_masuk) and personal withdrawal (pribadi / prive)
// move cash but are never part of business profit.

const String kModalMasuk = 'modal_masuk';

bool isCapitalInjection(TransactionModel t) =>
    t.isIncome && t.category == kModalMasuk;

bool isPersonalWithdrawal(TransactionModel t) =>
    !t.isIncome && (t.category == 'pribadi' || t.category == 'prive');

class LedgerTotals {
  /// Business income (excludes capital injections).
  final double pemasukan;

  /// Business expenses (excludes personal withdrawals).
  final double pengeluaran;
  final double modalMasuk;
  final double prive;

  /// Raw cash movement, including capital and prive.
  final double kasMasuk;
  final double kasKeluar;

  const LedgerTotals({
    required this.pemasukan,
    required this.pengeluaran,
    required this.modalMasuk,
    required this.prive,
    required this.kasMasuk,
    required this.kasKeluar,
  });

  /// pemasukan - pengeluaran
  double get untungBersih => pemasukan - pengeluaran;
}

LedgerTotals computeTotals(Iterable<TransactionModel> transactions) {
  double pemasukan = 0, pengeluaran = 0, modalMasuk = 0, prive = 0;
  double kasMasuk = 0, kasKeluar = 0;
  for (final t in transactions) {
    if (t.isIncome) {
      kasMasuk += t.amount;
      if (isCapitalInjection(t)) {
        modalMasuk += t.amount;
      } else {
        pemasukan += t.amount;
      }
    } else {
      kasKeluar += t.amount;
      if (isPersonalWithdrawal(t)) {
        prive += t.amount;
      } else {
        pengeluaran += t.amount;
      }
    }
  }
  return LedgerTotals(
    pemasukan: pemasukan,
    pengeluaran: pengeluaran,
    modalMasuk: modalMasuk,
    prive: prive,
    kasMasuk: kasMasuk,
    kasKeluar: kasKeluar,
  );
}
