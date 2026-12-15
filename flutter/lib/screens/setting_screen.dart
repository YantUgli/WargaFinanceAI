import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import '../providers/settings_provider.dart';
import '../theme/warga_theme.dart';
import '../widgets/field_header.dart';

// Bagian Pengaturan di layar Akun: BASE_URL backend, target keuntungan, dan
// info aplikasi. Tema selalu terang (lihat DESIGN.md).
class SettingsSection extends StatefulWidget {
  const SettingsSection({super.key});

  @override
  State<SettingsSection> createState() => _SettingsSectionState();
}

class _SettingsSectionState extends State<SettingsSection> {
  late final TextEditingController _baseUrlCtrl;
  late final TextEditingController _targetCtrl;

  @override
  void initState() {
    super.initState();
    final settings = context.read<SettingsProvider>();
    _baseUrlCtrl = TextEditingController(text: settings.baseUrl);
    _targetCtrl = TextEditingController(
      text: settings.targetLaba.toStringAsFixed(0),
    );
  }

  @override
  void dispose() {
    _baseUrlCtrl.dispose();
    _targetCtrl.dispose();
    super.dispose();
  }

  void _saveBaseUrl() {
    context.read<SettingsProvider>().setBaseUrl(_baseUrlCtrl.text);
    _toast('Alamat server disimpan');
  }

  void _saveTarget() {
    final value = double.tryParse(_targetCtrl.text.replaceAll('.', '')) ?? 0;
    context.read<SettingsProvider>().setTargetLaba(value);
    _toast('Target keuntungan disimpan');
  }

  void _toast(String msg) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(msg)));
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // ===== Backend (Chat AI) =====
        const SectionTitle('Server Chat AI'),
        PaperSheet(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              TextField(
                controller: _baseUrlCtrl,
                keyboardType: TextInputType.url,
                style: WargaType.body,
                decoration: const InputDecoration(
                  labelText: 'BASE_URL Backend',
                  hintText: 'http://10.0.2.2:3000',
                ),
              ),
              const SizedBox(height: 6),
              Text(
                'Dipakai menu Catat. 10.0.2.2 = localhost komputer dari emulator.',
                style: WargaType.meta,
              ),
              const SizedBox(height: 12),
              Align(
                alignment: Alignment.centerRight,
                child: FilledButton(
                  onPressed: _saveBaseUrl,
                  child: const Text('Simpan'),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 28),

        // ===== Target keuntungan =====
        const SectionTitle('Target Keuntungan Harian'),
        PaperSheet(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              TextField(
                controller: _targetCtrl,
                keyboardType: TextInputType.number,
                inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                style: WargaType.amountNote,
                decoration: const InputDecoration(
                  labelText: 'Target',
                  prefixText: 'Rp ',
                ),
              ),
              const SizedBox(height: 6),
              Text(
                'Dipakai garis target di Buku Kas.',
                style: WargaType.meta,
              ),
              const SizedBox(height: 12),
              Align(
                alignment: Alignment.centerRight,
                child: FilledButton(
                  onPressed: _saveTarget,
                  child: const Text('Simpan'),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 28),

        // ===== Tentang =====
        const SectionTitle('Tentang Aplikasi'),
        Card(
          child: Column(
            children: [
              ListTile(
                leading: Image.asset(
                  'assets/images/simbol-dua-warna-1024.png',
                  width: 28,
                  height: 28,
                  excludeFromSemantics: true,
                ),
                title: const Text('WargaFinance AI'),
                subtitle: const Text('Versi 1.0.0'),
              ),
              const Divider(indent: 16, endIndent: 16),
              const ListTile(
                leading: Icon(Icons.school_outlined),
                title: Text('UAS Mobile Programming'),
                subtitle: Text('Bryant Nanur — 04SIFP012'),
              ),
            ],
          ),
        ),
      ],
    );
  }
}
