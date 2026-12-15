import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';

import '../models/education_module.dart';
import '../providers/education_provider.dart';
import '../theme/warga_theme.dart';
import '../widgets/field_header.dart';

// One module: description, target, the sub-materi, an optional video link
// and the worked-case quiz. Pushed on top of the Belajar tab.
class EducationDetailScreen extends StatelessWidget {
  const EducationDetailScreen({super.key, required this.moduleId});

  final String moduleId;

  Future<void> _openVideo(BuildContext context, Uri uri) async {
    final messenger = ScaffoldMessenger.of(context);
    var opened = false;
    try {
      opened = await launchUrl(uri, mode: LaunchMode.externalApplication);
    } catch (_) {
      opened = false;
    }
    if (!opened) {
      messenger.showSnackBar(
        const SnackBar(content: Text('Video belum bisa dibuka di HP ini.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final prov = context.watch<EducationProvider>();
    EducationModule? m;
    for (final x in prov.modules) {
      if (x.id == moduleId) m = x;
    }
    if (m == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Belajar')),
        body: Center(
          child: Text('Materi tidak ditemukan.', style: WargaType.body),
        ),
      );
    }
    final module = m;
    final video = module.youtubeUri;
    final done = prov.isDone(module.id);

    return Scaffold(
      appBar: AppBar(title: const Text('Belajar')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
        children: [
          Text(
            '${module.difficulty} · ${module.duration}',
            style: WargaType.meta,
          ),
          const SizedBox(height: 4),
          Semantics(
            header: true,
            child: Text(module.title, style: WargaType.headline),
          ),
          const SizedBox(height: 8),
          Text(module.description, style: WargaType.body),
          if (done) ...[
            const SizedBox(height: 12),
            Row(
              children: [
                const Icon(Icons.check_circle, size: 20, color: Warna.income),
                const SizedBox(width: 6),
                Expanded(
                  child: Text(
                    'Selesai · Lencana ${module.badgeName}',
                    style: WargaType.label.copyWith(color: Warna.income),
                  ),
                ),
              ],
            ),
          ],
          const SizedBox(height: 24),
          const SectionTitle('Target capaian belajar'),
          PaperSheet(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                for (final t in module.targetCapaian)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 4),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Padding(
                          padding: EdgeInsets.only(top: 3),
                          child: Icon(
                            Icons.check,
                            size: 18,
                            color: Warna.income,
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(child: Text(t, style: WargaType.body)),
                      ],
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(height: 24),
          for (final s in module.subMateris) ...[
            SectionTitle(s.title),
            PaperSheet(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    s.shortIntro,
                    style: WargaType.bodyStrong.copyWith(
                      color: Warna.inkMuted,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(s.body, style: WargaType.body),
                ],
              ),
            ),
            const SizedBox(height: 24),
          ],
          if (video != null) ...[
            const SectionTitle('Video'),
            PaperSheet(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  if ((module.youtubeTitle ?? '').isNotEmpty) ...[
                    Text(module.youtubeTitle!, style: WargaType.bodyStrong),
                    const SizedBox(height: 12),
                  ],
                  OutlinedButton.icon(
                    onPressed: () => _openVideo(context, video),
                    icon: const Icon(Icons.play_circle_outline),
                    label: const Text('Tonton di YouTube'),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
          ],
          _QuizCard(
            key: ValueKey(module.id),
            module: module,
            onPassed: () => context.read<EducationProvider>().markDone(module.id),
          ),
        ],
      ),
    );
  }
}

// The worked case as a one-question quiz. A wrong answer can be retried; the
// explanation shows after a correct one (same as the web). Passing is saved
// per user through EducationProvider.
class _QuizCard extends StatefulWidget {
  const _QuizCard({super.key, required this.module, required this.onPassed});

  final EducationModule module;
  final VoidCallback onPassed;

  @override
  State<_QuizCard> createState() => _QuizCardState();
}

class _QuizCardState extends State<_QuizCard> {
  int? _selected;
  bool _checked = false;

  PracticeScenario get _q => widget.module.practiceScenario;
  bool get _correct => _selected == _q.correctIndex;

  void _check() {
    if (_selected == null) return;
    setState(() => _checked = true);
    if (_correct) widget.onPassed();
  }

  void _retry() => setState(() {
    _selected = null;
    _checked = false;
  });

  @override
  Widget build(BuildContext context) {
    final field = context.warna;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SectionTitle(_q.title),
        PaperSheet(
          color: field.fieldTint,
          child: Text(_q.instructions, style: WargaType.body),
        ),
        const SizedBox(height: 16),
        Semantics(
          header: true,
          child: Text(_q.question, style: WargaType.titleSmall),
        ),
        const SizedBox(height: 12),
        for (int i = 0; i < _q.options.length; i++) ...[
          if (i > 0) const SizedBox(height: 8),
          _option(i),
        ],
        const SizedBox(height: 16),
        if (_checked)
          Semantics(
            liveRegion: true,
            child: Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: _correct ? Warna.incomeTint : Warna.expenseTint,
                borderRadius: BorderRadius.circular(WargaTheme.radiusSheet),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    _correct
                        ? 'Jawaban Anda benar!'
                        : 'Jawaban kurang tepat. Coba lagi.',
                    style: WargaType.titleSmall.copyWith(
                      color: _correct ? Warna.income : Warna.expense,
                    ),
                  ),
                  if (_correct) ...[
                    const SizedBox(height: 4),
                    Text(_q.explanation, style: WargaType.body),
                  ],
                ],
              ),
            ),
          ),
        const SizedBox(height: 16),
        if (!_checked)
          FilledButton(
            onPressed: _selected == null ? null : _check,
            child: const Text('Periksa jawaban'),
          )
        else if (!_correct)
          FilledButton(onPressed: _retry, child: const Text('Coba lagi'))
        else
          OutlinedButton(
            onPressed: () => Navigator.of(context).maybePop(),
            child: const Text('Selesai, kembali ke daftar'),
          ),
      ],
    );
  }

  Widget _option(int i) {
    final selected = _selected == i;
    final isAnswer = i == _q.correctIndex;
    Color border = Warna.lineStrong;
    Color fill = Warna.sheet;
    IconData? mark;
    Color markColor = Warna.ink;
    if (_checked) {
      if (isAnswer) {
        border = Warna.income;
        fill = Warna.incomeTint;
        mark = Icons.check_circle;
        markColor = Warna.income;
      } else if (selected) {
        border = Warna.expense;
        fill = Warna.expenseTint;
        mark = Icons.cancel;
        markColor = Warna.expense;
      } else {
        border = Warna.line;
      }
    } else if (selected) {
      border = context.warna.field;
      fill = context.warna.fieldTint;
    }

    final letter = String.fromCharCode(65 + i);
    return Semantics(
      button: true,
      selected: selected,
      enabled: !_checked,
      child: Material(
        color: fill,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(WargaTheme.radiusControl),
          side: BorderSide(color: border, width: selected || _checked ? 2 : 1.5),
        ),
        child: InkWell(
          customBorder: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(WargaTheme.radiusControl),
          ),
          onTap: _checked ? null : () => setState(() => _selected = i),
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 48),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('$letter.', style: WargaType.bodyStrong),
                  const SizedBox(width: 8),
                  Expanded(child: Text(_q.options[i], style: WargaType.body)),
                  if (mark != null) ...[
                    const SizedBox(width: 8),
                    Icon(mark, color: markColor),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
