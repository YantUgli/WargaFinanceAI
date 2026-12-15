// Unit test aturan "cek dulu" (draf) untuk hasil baca chat.

import 'package:flutter_test/flutter_test.dart';

import 'package:uas_04sifp012_bryant_nanur/models/transaction.dart';
import 'package:uas_04sifp012_bryant_nanur/services/confidence.dart';

List<TransactionModel> _entries(String type, List<double> amounts) => [
  for (final a in amounts)
    TransactionModel(
      type: type,
      amount: a,
      category: 'lain_lain',
      note: 'x',
      date: '2026-06-30',
    ),
];

void main() {
  group('median', () {
    test('kosong, ganjil, genap', () {
      expect(median([]), 0);
      expect(median([5, 1, 3]), 3);
      expect(median([1, 2, 3, 10]), 2.5);
    });
  });

  group('isAmountOutlier', () {
    final five = _entries(TransactionModel.typeIncome, [
      10000,
      20000,
      20000,
      30000,
      40000,
    ]); // median 20000

    test('butuh minimal 5 catatan sejenis', () {
      expect(
        isAmountOutlier(10000000, TransactionModel.typeIncome, five.sublist(0, 4)),
        isFalse,
      );
      expect(
        isAmountOutlier(10000000, TransactionModel.typeIncome, five),
        isTrue,
      );
    });

    test('harus lebih dari 10x median (bukan sama dengan)', () {
      expect(isAmountOutlier(200000, TransactionModel.typeIncome, five), isFalse);
      expect(isAmountOutlier(200001, TransactionModel.typeIncome, five), isTrue);
    });

    test('hanya dibandingkan dengan tipe yang sama', () {
      final mixed = [
        ...five,
        ..._entries(TransactionModel.typeExpense, [1000, 1000, 1000, 1000, 1000]),
      ];
      expect(isAmountOutlier(100000, TransactionModel.typeExpense, mixed), isTrue);
      expect(isAmountOutlier(100000, TransactionModel.typeIncome, mixed), isFalse);
      expect(isAmountOutlier(100000, TransactionModel.typeExpense, five), isFalse);
    });
  });

  group('draftReason', () {
    final five = _entries(TransactionModel.typeExpense, [
      10000,
      10000,
      10000,
      10000,
      10000,
    ]);

    test('hasil parser cadangan selalu jadi draf', () {
      expect(
        draftReason(
          fromFallback: true,
          amount: 5000,
          type: TransactionModel.typeExpense,
          existing: const [],
        ),
        DraftReason.offline,
      );
    });

    test('nominal mencolok dari AI jadi draf', () {
      expect(
        draftReason(
          fromFallback: false,
          amount: 500000,
          type: TransactionModel.typeExpense,
          existing: five,
        ),
        DraftReason.outlier,
      );
    });

    test('hasil AI biasa langsung disimpan', () {
      expect(
        draftReason(
          fromFallback: false,
          amount: 50000,
          type: TransactionModel.typeExpense,
          existing: five,
        ),
        isNull,
      );
    });
  });
}
