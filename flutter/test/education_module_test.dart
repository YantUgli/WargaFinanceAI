import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:uas_04sifp012_bryant_nanur/models/education_module.dart';

// Parses the real bundled asset. `flutter test` runs with the package root
// (flutter/) as the working directory.
void main() {
  final source = File('assets/content/education.json').readAsStringSync();

  test('parses the five bundled modules', () {
    final modules = EducationModule.parseList(source);
    expect(modules.length, 5);
    expect(modules.map((m) => m.id).toSet().length, 5);
    expect(modules.first.id, 'lit-dasar');
  });

  test('every quiz has an answer inside its options', () {
    for (final m in EducationModule.parseList(source)) {
      final q = m.practiceScenario;
      expect(q.options.length, greaterThanOrEqualTo(2), reason: m.id);
      expect(q.correctIndex, inInclusiveRange(0, q.options.length - 1));
      expect(m.subMateris, isNotEmpty, reason: m.id);
    }
  });

  test('youtubeUri keeps only the video id', () {
    final modules = EducationModule.parseList(source);
    final withQuery = modules.firstWhere(
      (m) => (m.youtubeId ?? '').contains('?'),
    );
    expect(withQuery.youtubeUri.toString(), startsWith('https://www.youtube.com/watch?v='));
    expect(withQuery.youtubeUri.toString(), isNot(contains('si=')));
  });
}
