import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';

import '../providers/auth_provider.dart';
import '../providers/settings_provider.dart';
import '../theme/warga_theme.dart';
import '../widgets/field_header.dart';

// Layar Setting — konfigurasi BASE_URL backend, target keuntungan,
// info aplikasi, dan logout. Tema selalu terang (lihat DESIGN.md).
class SettingScreen extends StatefulWidget {
  const SettingScreen({super.key});

  @override
  State<SettingScreen> createState() => _SettingScreenState();
}

class _SettingScreenState extends State<SettingScreen> {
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

  Future<void> _confirmLogout() async {
    final yes = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Keluar?'),
        content: const Text('Yakin ingin keluar dari akun ini?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            style: TextButton.styleFrom(foregroundColor: Warna.ink),
            child: const Text('Batal'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Warna.expense),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Keluar'),
          ),
        ],
      ),
    );
    if (yes == true && mounted) {
      context.read<AuthProvider>().logout();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Setting')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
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
              children: const [
                ListTile(
                  leading: Icon(Icons.info_outline),
                  title: Text('WargaFinance AI'),
                  subtitle: Text('Versi 1.0.0'),
                ),
                Divider(indent: 16, endIndent: 16),
                ListTile(
                  leading: Icon(Icons.school_outlined),
                  title: Text('UAS Mobile Programming'),
                  subtitle: Text('Bryant Nanur — 04SIFP012'),
                ),
              ],
            ),
          ),
          const SizedBox(height: 28),

          // ===== Logout =====
          OutlinedButton.icon(
            style: OutlinedButton.styleFrom(
              foregroundColor: Warna.expense,
              side: const BorderSide(color: Warna.expense, width: 1.5),
            ),
            onPressed: _confirmLogout,
            icon: const Icon(Icons.logout),
            label: const Text('Keluar'),
          ),
        ],
      ),
    );
  }
}
