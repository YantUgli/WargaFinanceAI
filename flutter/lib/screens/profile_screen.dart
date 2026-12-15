import 'dart:io';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/auth_provider.dart';
import '../providers/transaction_provider.dart';
import '../theme/warga_theme.dart';
import '../widgets/amount.dart';
import '../widgets/transaction_tile.dart';
import 'edit_profile_screen.dart';

// Bagian Profil di layar Akun: info pemilik, statistik singkat, Edit Profil.
// Bukan layar sendiri; AccountScreen yang memegang Scaffold dan tombol Keluar.
class ProfileSection extends StatelessWidget {
  const ProfileSection({super.key});

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().currentUser;
    final prov = context.watch<TransactionProvider>();
    final path = user?.photoPath;
    final hasPhoto = path != null && File(path).existsSync();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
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
          ],
        ),
      ],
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
