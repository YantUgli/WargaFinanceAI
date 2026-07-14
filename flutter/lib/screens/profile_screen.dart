import 'dart:io';

import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/auth_provider.dart';
import '../providers/transaction_provider.dart';
import '../utils/app_colors.dart';
import '../utils/formatter.dart';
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
            child: const Text('Batal'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: AppColors.red),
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

    return Scaffold(
      appBar: AppBar(
        title: const Text('Profil'),
        backgroundColor: AppColors.emerald,
        foregroundColor: Colors.white,
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // Kartu identitas
          Container(
            width: double.infinity,
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [AppColors.emerald, AppColors.teal],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(20),
            ),
            child: Column(
              children: [
                // Avatar (komponen multimedia: Image/Icon).
                // Tampilkan foto profil bila ada; jika tidak, pakai ikon.
                Builder(builder: (_) {
                  final path = user?.photoPath;
                  final hasPhoto = path != null && File(path).existsSync();
                  return CircleAvatar(
                    radius: 44,
                    backgroundColor: Colors.white,
                    backgroundImage:
                        hasPhoto ? FileImage(File(path)) : null,
                    child: hasPhoto
                        ? null
                        : const Icon(Icons.person,
                            size: 52, color: AppColors.emerald),
                  );
                }),
                const SizedBox(height: 12),
                Text(
                  user?.name ?? '-',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 20,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                const SizedBox(height: 2),
                Text(user?.email ?? '-',
                    style: const TextStyle(color: Colors.white70)),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Statistik singkat
          Row(
            children: [
              Expanded(
                child: _statCard(context, 'Total Transaksi',
                    '${prov.transactions.length}', Icons.receipt_long),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: _statCard(context, 'Saldo',
                    Formatter.rupiah(prov.balance), Icons.savings),
              ),
            ],
          ),
          const SizedBox(height: 16),

          // Detail usaha
          Card(
            shape:
                RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            child: Column(
              children: [
                _infoTile(context, Icons.storefront, 'Nama Usaha',
                    (user?.shopName.isNotEmpty ?? false) ? user!.shopName : '-'),
                const Divider(height: 1),
                _infoTile(
                    context, Icons.email_outlined, 'Email', user?.email ?? '-'),
              ],
            ),
          ),
          const SizedBox(height: 16),

          // Aksi
          Card(
            shape:
                RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
            child: Column(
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
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.logout, color: AppColors.red),
                  title: const Text('Keluar',
                      style: TextStyle(color: AppColors.red)),
                  onTap: () => _confirmLogout(context),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _statCard(
      BuildContext context, String label, String value, IconData icon) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.card(context),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.cardBorder(context)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: AppColors.emerald),
          const SizedBox(height: 8),
          Text(label,
              style:
                  TextStyle(color: AppColors.subtleText(context), fontSize: 12)),
          const SizedBox(height: 2),
          Text(value,
              style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
        ],
      ),
    );
  }

  Widget _infoTile(
      BuildContext context, IconData icon, String label, String value) {
    return ListTile(
      leading: Icon(icon, color: AppColors.emerald),
      title: Text(label, style: const TextStyle(fontSize: 13)),
      subtitle: Text(value,
          style: TextStyle(
              fontWeight: FontWeight.w600,
              color: AppColors.primaryText(context))),
    );
  }
}
