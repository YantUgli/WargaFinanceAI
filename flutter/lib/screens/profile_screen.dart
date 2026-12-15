import 'dart:io';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/auth_provider.dart';
import '../providers/transaction_provider.dart';
import '../theme/warga_theme.dart';
import '../widgets/amount.dart';
import '../widgets/transaction_tile.dart';
import 'edit_profile_screen.dart';

// Layar Profil — info pemilik + statistik singkat + tombol logout.
// Foto profil (image_picker) ditambahkan pada Fase 5.
class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  Future<void> _confirmLogout(BuildContext context) async {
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
    if (yes == true && context.mounted) {
      context.read<AuthProvider>().logout();
    }
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().currentUser;
    final prov = context.watch<TransactionProvider>();
    final path = user?.photoPath;
    final hasPhoto = path != null && File(path).existsSync();

    return Scaffold(
      appBar: AppBar(title: const Text('Profil')),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 32),
        children: [
          // Identitas: foto profil (komponen multimedia: Image/Icon), nama, email
          Row(
            children: [
              CircleAvatar(
                radius: 36,
                backgroundColor: Warna.paperSunk,
                backgroundImage: hasPhoto ? FileImage(File(path)) : null,
                child: hasPhoto
                    ? null
                    : const Icon(
                        Icons.person_outline,
                        size: 40,
                        color: Warna.inkMuted,
                      ),
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(user?.name ?? '-', style: WargaType.headline),
                    Text(user?.email ?? '-', style: WargaType.meta),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 24),

          // Ringkasan singkat
          LedgerSheet(
            children: [
              _row(
                'Jumlah catatan',
                Text('${prov.transactions.length}', style: WargaType.amountRow),
              ),
              _row('Saldo', Amount(prov.balance)),
            ],
          ),
          const SizedBox(height: 16),

          // Detail usaha
          LedgerSheet(
            children: [
              _info(
                'Nama Usaha',
                (user?.shopName.isNotEmpty ?? false) ? user!.shopName : '-',
              ),
              _info('Email', user?.email ?? '-'),
            ],
          ),
          const SizedBox(height: 16),

          // Aksi
          LedgerSheet(
            children: [
              ListTile(
                leading: const Icon(Icons.edit_outlined),
                title: const Text('Edit Profil'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () {
                  Navigator.of(context).push(
                    MaterialPageRoute(
                      builder: (_) => const EditProfileScreen(),
                    ),
                  );
                },
              ),
              ListTile(
                leading: const Icon(Icons.logout, color: Warna.expense),
                title: Text(
                  'Keluar',
                  style: WargaType.bodyStrong.copyWith(color: Warna.expense),
                ),
                onTap: () => _confirmLogout(context),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _row(String label, Widget value) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      child: Row(
        children: [
          Expanded(child: Text(label, style: WargaType.body)),
          value,
        ],
      ),
    );
  }

  Widget _info(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: WargaType.meta),
          const SizedBox(height: 2),
          Text(value, style: WargaType.bodyStrong),
        ],
      ),
    );
  }
}
