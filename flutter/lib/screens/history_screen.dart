import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/transaction.dart';
import '../providers/transaction_provider.dart';
import '../utils/formatter.dart';
import '../widgets/transaction_form_sheet.dart';
import '../widgets/transaction_tile.dart';

// Layar "Riwayat Transaksi".
// Menampilkan ringkasan + daftar transaksi yang dikelompokkan per tanggal,
// serta menyediakan operasi CRUD lengkap (tambah, lihat, edit, hapus).
class HistoryScreen extends StatelessWidget {
  const HistoryScreen({super.key});

  static const _emerald = Color(0xFF059669);
  static const _red = Color(0xFFDC2626);

  // Buka form tambah/edit sebagai modal bottom sheet.
  Future<void> _openForm(BuildContext context, {TransactionModel? existing}) async {
    final saved = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true, // agar bisa naik mengikuti keyboard
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => TransactionFormSheet(existing: existing),
    );

    // Beri umpan balik (SnackBar) setelah berhasil simpan.
    if (saved == true && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(existing == null
              ? 'Transaksi berhasil ditambahkan'
              : 'Transaksi berhasil diperbarui'),
          backgroundColor: _emerald,
        ),
      );
    }
  }

  // Konfirmasi sebelum hapus menggunakan AlertDialog
  // (memenuhi salah satu komponen multimedia wajib: Alert Dialog).
  Future<void> _confirmDelete(BuildContext context, TransactionModel trx) async {
    final yes = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Hapus Transaksi?'),
        content: Text(
          'Yakin ingin menghapus "${trx.note.isEmpty ? trx.category : trx.note}"? '
          'Tindakan ini tidak bisa dibatalkan.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Batal'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: _red),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Hapus'),
          ),
        ],
      ),
    );

    if (yes == true && context.mounted) {
      await context.read<TransactionProvider>().deleteTransaction(trx.id!);
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Transaksi dihapus'),
            backgroundColor: _red,
          ),
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      // Latar mengikuti tema (mendukung mode gelap dari Setting).
      appBar: AppBar(
        title: const Text('Riwayat Transaksi'),
        backgroundColor: _emerald,
        foregroundColor: Colors.white,
      ),
      body: Consumer<TransactionProvider>(
        builder: (context, prov, _) {
          if (prov.isLoading && prov.transactions.isEmpty) {
            return const Center(child: CircularProgressIndicator());
          }
          return Column(
            children: [
              _summary(prov),
              Expanded(
                child: prov.transactions.isEmpty
                    ? _emptyState()
                    : RefreshIndicator(
                        onRefresh: prov.loadTransactions,
                        child: _buildGroupedList(context, prov),
                      ),
              ),
            ],
          );
        },
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openForm(context),
        backgroundColor: _emerald,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add),
        label: const Text('Tambah'),
      ),
    );
  }

  // Kartu ringkasan: total pemasukan, pengeluaran, dan saldo.
  Widget _summary(TransactionProvider prov) {
    return Container(
      margin: const EdgeInsets.all(12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [_emerald, Color(0xFF14B8A6)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          _summaryItem('Pemasukan', prov.totalIncome),
          _summaryItem('Pengeluaran', prov.totalExpense),
          _summaryItem('Saldo', prov.balance),
        ],
      ),
    );
  }

  Widget _summaryItem(String label, double value) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(label, style: const TextStyle(color: Colors.white70, fontSize: 12)),
        const SizedBox(height: 4),
        Text(
          Formatter.rupiah(value),
          style: const TextStyle(
            color: Colors.white,
            fontWeight: FontWeight.bold,
            fontSize: 14,
          ),
        ),
      ],
    );
  }

  Widget _emptyState() {
    return ListView(
      // ListView agar tetap bisa di-pull-to-refresh walau kosong.
      children: const [
        SizedBox(height: 120),
        Icon(Icons.receipt_long, size: 72, color: Colors.grey),
        SizedBox(height: 12),
        Center(
          child: Text(
            'Belum ada transaksi.\nTekan tombol "Tambah" untuk mulai mencatat.',
            textAlign: TextAlign.center,
            style: TextStyle(color: Colors.grey),
          ),
        ),
      ],
    );
  }

  // Daftar transaksi dikelompokkan per tanggal dengan header tanggal.
  Widget _buildGroupedList(BuildContext context, TransactionProvider prov) {
    final Map<String, List<TransactionModel>> grouped = {};
    for (final t in prov.transactions) {
      grouped.putIfAbsent(t.date, () => []).add(t);
    }
    final dates = grouped.keys.toList()..sort((a, b) => b.compareTo(a));

    return ListView.builder(
      padding: const EdgeInsets.only(bottom: 90, top: 4),
      itemCount: dates.length,
      itemBuilder: (context, i) {
        final date = dates[i];
        final items = grouped[date]!;
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 4),
              child: Text(
                Formatter.hari(date),
                style: TextStyle(
                  fontWeight: FontWeight.bold,
                  color: Colors.grey[700],
                ),
              ),
            ),
            ...items.map((t) => TransactionTile(
                  trx: t,
                  onTap: () => _openForm(context, existing: t),
                  onDelete: () => _confirmDelete(context, t),
                )),
          ],
        );
      },
    );
  }
}
