// Menjalankan LocalParser terhadap fixtures/parser-cases.json, berkas yang
// sama dengan test web (frontend/lib/parserFixtures.test.ts), supaya kedua
// parser cadangan tidak diam-diam berbeda.
//
// `flutter test` berjalan dengan cwd = folder flutter/, jadi fixture dibaca
// lewat path relatif ../fixtures tanpa perlu dibundel sebagai asset.

import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

import 'package:uas_04sifp012_bryant_nanur/services/local_parser.dart';

const _today = '2026-12-15';

String _daysBefore(String iso, int days) {
  final d = DateTime.parse('${iso}T00:00:00Z').subtract(Duration(days: days));
  return '${d.year.toString().padLeft(4, '0')}-'
      '${d.month.toString().padLeft(2, '0')}-'
      '${d.day.toString().padLeft(2, '0')}';
}

void main() {
  final file = File('../fixtures/parser-cases.json');
  final cases = (jsonDecode(file.readAsStringSync()) as List)
      .cast<Map<String, dynamic>>();

  test('fixture file has cases', () {
    expect(cases, isNotEmpty);
  });

  group('LocalParser shared fixtures', () {
    for (final c in cases) {
      final input = c['input'] as String;
      final expected = c['expected'] as Map<String, dynamic>;
      final daysAgo = (c['daysAgo'] as num?)?.toInt() ?? 0;

      test(input, () {
        final r = LocalParser.parse(input, today: _today);
        expect(r.nominal, (expected['nominal'] as num).toDouble());
        expect(r.tipe, expected['tipe']);
        expect(r.kategori, expected['kategori']);
        expect(r.tanggal, _daysBefore(_today, daysAgo));
      });
    }
  });
}
