import 'package:flutter_test/flutter_test.dart';

import 'package:uas_04sifp012_bryant_nanur/models/categories.dart';
import 'package:uas_04sifp012_bryant_nanur/models/chat_parse_result.dart';
import 'package:uas_04sifp012_bryant_nanur/models/transaction.dart';
import 'package:uas_04sifp012_bryant_nanur/utils/ledger.dart';

TransactionModel _tx(String type, String category, double amount) =>
    TransactionModel(
      type: type,
      amount: amount,
      category: category,
      note: 'x',
      date: '2026-12-14',
    );

ChatParseResult _parsed(String tipe, String kategori) => ChatParseResult(
  deskripsi: 'x',
  nominal: 1000,
  tipe: tipe,
  kategori: kategori,
  tanggal: '2026-12-14',
  reply: '',
);

void main() {
  group('computeTotals', () {
    // Same scenario as computeTotals in frontend/lib/ledger.test.ts.
    test('excludes modal_masuk and pribadi from profit but keeps them in cash',
        () {
      final totals = computeTotals([
        _tx('income', 'penjualan', 500000),
        _tx('income', 'modal_masuk', 1000000),
        _tx('expense', 'bahan_baku', 200000),
        _tx('expense', 'pribadi', 50000),
      ]);
      expect(totals.pemasukan, 500000);
      expect(totals.pengeluaran, 200000);
      expect(totals.untungBersih, 300000);
      expect(totals.modalMasuk, 1000000);
      expect(totals.prive, 50000);
      expect(totals.kasMasuk, 1500000);
      expect(totals.kasKeluar, 250000);
    });

    test('legacy prive expense is treated as personal withdrawal', () {
      final totals = computeTotals([_tx('expense', 'prive', 70000)]);
      expect(totals.prive, 70000);
      expect(totals.untungBersih, 0);
      expect(totals.kasKeluar, 70000);
    });

    test('modal_masuk typed as expense is an ordinary expense', () {
      final totals = computeTotals([_tx('expense', 'modal_masuk', 10)]);
      expect(totals.pengeluaran, 10);
      expect(totals.modalMasuk, 0);
    });
  });

  group('Categories', () {
    test('contain all web categories', () {
      expect(Categories.income,
          ['penjualan', 'keuntungan', 'modal_masuk', 'lain_lain']);
      expect(Categories.expense,
          ['bahan_baku', 'operasional', 'pribadi', 'kerugian', 'lain_lain']);
      final all = {...Categories.income, ...Categories.expense};
      expect(all.length, 8); // lain_lain is shared; web counts prive as a 9th key
    });

    test('modal_masuk has the web label', () {
      expect(Categories.label('modal_masuk'), 'Suntikan Dana Modal');
    });

    test('every label equals the web CATEGORY_LABELS', () {
      // Copy of CATEGORY_LABELS in frontend/lib/ledger.ts. Update both together.
      const webLabels = {
        'penjualan': 'Penjualan Barang',
        'keuntungan': 'Keuntungan Tambahan',
        'modal_masuk': 'Suntikan Dana Modal',
        'prive': 'Ambil Pribadi (Prive)',
        'bahan_baku': 'Bahan Baku Kulakan',
        'operasional': 'Biaya Operasional',
        'pribadi': 'Pengeluaran Pribadi',
        'kerugian': 'Kerugian Barang',
        'lain_lain': 'Lain-Lain Usaha',
      };
      expect(Categories.labels, webLabels);
      for (final e in webLabels.entries) {
        expect(Categories.label(e.key), e.value);
      }
      for (final k in [...Categories.income, ...Categories.expense]) {
        expect(webLabels.containsKey(k), isTrue);
      }
      expect(Categories.label('unknown_key'), 'unknown_key');
    });
  });

  group('ChatParseResult.toTransaction', () {
    test('keeps modal_masuk for income', () {
      expect(_parsed('pemasukan', 'modal_masuk').toTransaction().category,
          'modal_masuk');
    });

    test('modal_masuk as expense falls back to lain_lain', () {
      expect(_parsed('pengeluaran', 'modal_masuk').toTransaction().category,
          'lain_lain');
    });

    test('legacy prive expense becomes pribadi', () {
      expect(_parsed('pengeluaran', 'prive').toTransaction().category,
          'pribadi');
    });

    test('unknown category falls back to lain_lain', () {
      expect(_parsed('pemasukan', 'ngawur').toTransaction().category,
          'lain_lain');
    });
  });
}
