// Unit test ringan untuk model & formatter inti aplikasi.
// (Test default "counter" bawaan flutter create sudah tidak relevan.)

import 'package:flutter_test/flutter_test.dart';

import 'package:uas_04sifp012_bryant_nanur/models/transaction.dart';
import 'package:uas_04sifp012_bryant_nanur/services/local_parser.dart';
import 'package:uas_04sifp012_bryant_nanur/utils/formatter.dart';

void main() {
  group('TransactionModel', () {
    test('toMap & fromMap konsisten (round-trip)', () {
      const trx = TransactionModel(
        id: 1,
        type: TransactionModel.typeIncome,
        amount: 20000,
        category: 'penjualan',
        note: 'Jual 12 porsi',
        date: '2026-06-30',
      );

      final restored = TransactionModel.fromMap(trx.toMap());

      expect(restored.id, 1);
      expect(restored.type, TransactionModel.typeIncome);
      expect(restored.amount, 20000);
      expect(restored.category, 'penjualan');
      expect(restored.note, 'Jual 12 porsi');
      expect(restored.date, '2026-06-30');
      expect(restored.isIncome, isTrue);
    });

    test('copyWith mengubah sebagian field saja', () {
      const trx = TransactionModel(
        type: TransactionModel.typeExpense,
        amount: 5000,
        category: 'operasional',
        note: 'Beli gas',
        date: '2026-06-30',
      );

      final edited = trx.copyWith(amount: 7000);
      expect(edited.amount, 7000);
      expect(edited.category, 'operasional'); // tidak berubah
      expect(edited.isIncome, isFalse);
    });
  });

  group('Formatter', () {
    test('rupiah memformat angka ke format Rupiah', () {
      expect(Formatter.rupiah(20000), 'Rp 20.000');
    });
  });

  group('LocalParser (parser offline)', () {
    test('mendeteksi pemasukan + nominal dari satuan "rb"', () {
      final r = LocalParser.parse('laku 12 porsi nasi goreng 240rb');
      expect(r.tipe, 'pemasukan');
      expect(r.kategori, 'penjualan');
      expect(r.nominal, 240000);
    });

    test('beberapa angka biasa -> ambil yang terbesar sebagai nominal', () {
      final r = LocalParser.parse('laku 12 porsi 20000');
      expect(r.nominal, 20000);
      expect(r.tipe, 'pemasukan');
    });

    test('kata "beli" + bahan -> pengeluaran kategori bahan_baku', () {
      final r = LocalParser.parse('beli beras 50rb');
      expect(r.tipe, 'pengeluaran');
      expect(r.kategori, 'bahan_baku');
      expect(r.nominal, 50000);
    });

    test('kata "rugi/rusak" -> kategori kerugian', () {
      final r = LocalParser.parse('barang rusak rugi 30rb');
      expect(r.tipe, 'pengeluaran');
      expect(r.kategori, 'kerugian');
      expect(r.nominal, 30000);
    });

    test('hasil parse bisa dikonversi ke TransactionModel yang valid', () {
      final trx = LocalParser.parse('beli gas 22rb').toTransaction();
      expect(trx.type, TransactionModel.typeExpense);
      expect(trx.category, 'operasional');
      expect(trx.amount, 22000);
    });
  });
}
