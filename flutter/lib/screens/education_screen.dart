import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/education_module.dart';
import '../providers/education_provider.dart';
import '../theme/warga_theme.dart';
import '../widgets/field_header.dart';
import '../widgets/guilloche_line.dart';
import 'education_detail_screen.dart';

// Belajar: the module list on the Rp5.000 brown field. Same five modules as
// the web app (frontend/content/education.json). Tap a module to read it and take
// its quiz.
class EducationScreen extends StatelessWidget {
  const EducationScreen({super.key});

  void _open(BuildContext context, EducationModule m) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        // A pushed route sits under MaterialApp, so it needs the tab theme.
        builder: (_) => Theme(
          data: WargaTheme.belajar,
          child: EducationDetailScreen(moduleId: m.id),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Consumer<EducationProvider>(
        builder: (context, prov, _) {
          final total = prov.modules.length;
          final done = prov.doneCount;
          return ListView(
            padding: EdgeInsets.zero,
            children: [
              FieldHeader(
                title: 'Belajar',
                subtitle: total == 0
                    ? 'Materi singkat untuk usaha warung'
                    : '$done dari $total materi selesai',
                child: GuillocheLine(fill: total == 0 ? 0 : done / total),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 24, 16, 32),
                child: _content(context, prov),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget _content(BuildContext context, EducationProvider prov) {
    if (prov.isLoading) {
      return const Padding(
        padding: EdgeInsets.all(24),
        child: Center(child: CircularProgressIndicator()),
      );
    }
    if (prov.error != null || prov.modules.isEmpty) {
      return PaperSheet(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              prov.error ?? 'Belum ada materi.',
              style: WargaType.body,
            ),
            const SizedBox(height: 12),
            OutlinedButton(
              onPressed: prov.loadModules,
              child: const Text('Coba lagi'),
            ),
          ],
        ),
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (int i = 0; i < prov.modules.length; i++) ...[
          if (i > 0) const SizedBox(height: 12),
          _ModuleCard(
            module: prov.modules[i],
            done: prov.isDone(prov.modules[i].id),
            onTap: () => _open(context, prov.modules[i]),
          ),
        ],
      ],
    );
  }
}

class _ModuleCard extends StatelessWidget {
  const _ModuleCard({
    required this.module,
    required this.done,
    required this.onTap,
  });

  final EducationModule module;
  final bool done;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final fieldDeep = context.warna.fieldDeep;
    return Card(
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                '${module.difficulty} · ${module.duration}',
                style: WargaType.meta,
              ),
              const SizedBox(height: 4),
              Text(module.title, style: WargaType.titleSmall),
              const SizedBox(height: 4),
              Text(
                module.shortDescription,
                style: WargaType.body.copyWith(color: Warna.inkMuted),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  if (done)
                    Expanded(
                      child: Row(
                        children: [
                          const Icon(
                            Icons.check_circle,
                            size: 20,
                            color: Warna.income,
                          ),
                          const SizedBox(width: 6),
                          Expanded(
                            child: Text(
                              'Selesai · Lencana ${module.badgeName}',
                              style: WargaType.label.copyWith(
                                color: Warna.income,
                              ),
                            ),
                          ),
                        ],
                      ),
                    )
                  else
                    const Spacer(),
                  Text(
                    'Buka materi',
                    style: WargaType.label.copyWith(color: fieldDeep),
                  ),
                  Icon(Icons.chevron_right, color: fieldDeep),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
