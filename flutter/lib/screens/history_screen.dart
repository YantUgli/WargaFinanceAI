import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/transaction.dart';
import '../providers/transaction_provider.dart';
import '../theme/warga_theme.dart';
import '../utils/formatter.dart';
import '../widgets/amount.dart';
import '../widgets/field_header.dart';
import '../widgets/transaction_form_sheet.dart';
import '../widgets/transaction_tile.dart';

// Layar "Riwayat Transaksi" (dibuka dari Buku Kas lewat "Lihat semua riwayat").
// Menampilkan ringkasan + daftar transaksi yang dikelompokkan per tanggal,
// serta menyediakan operasi CRUD lengkap (tambah, lihat, edit, hapus).
class HistoryScreen extends StatelessWidget {
  const HistoryScreen({super.key});

  // Buka form tambah/edit sebagai modal bottom sheet.
  Future<void> _openForm(
    BuildContext context, {
    TransactionModel? existing,
  }) async {
    final saved = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true, // agar bisa naik mengikuti keyboard
      builder: (_) => TransactionFormSheet(existing: existing),
    );

    // Beri umpan balik (SnackBar) setelah berhasil simpan.
    if (saved == true && context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            existing == null
                ? 'Transaksi berhasil ditambahkan'
                : 'Transaksi berhasil diperbarui',
          ),
        ),
      );
    }
  }

  // Konfirmasi sebelum hapus menggunakan AlertDialog
  // (memenuhi salah satu komponen multimedia wajib: Alert Dialog).
  Future<void> _confirmDelete(
    BuildContext context,
    TransactionModel trx,
  ) async {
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
            style: TextButton.styleFrom(foregroundColor: Warna.ink),
            child: const Text('Batal'),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Warna.expense),
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Hapus'),
          ),
        ],
      ),
    );

    if (yes == true && context.mounted) {
      await context.read<TransactionProvider>().deleteTransaction(trx.id!);
      if (context.mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(const SnackBar(content: Text('Transaksi dihapus')));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Consumer<TransactionProvider>(
        builder: (context, prov, _) {
          return Column(
            children: [
              FieldHeader(
                title: 'Riwayat',
                // Dibuka dari Buku Kas sebagai layar tersendiri: perlu tombol kembali.
                leading: Padding(
                  padding: const EdgeInsets.only(right: 4),
                  child: IconButton(
                    tooltip: 'Kembali',
                    onPressed: () => Navigator.of(context).maybePop(),
                    icon: const Icon(Icons.arrow_back),
                    style: IconButton.styleFrom(
                      foregroundColor: Warna.onField,
                      minimumSize: const Size(48, 48),
                    ),
                  ),
                ),
                child: _summary(prov),
              ),
              Expanded(
                child: prov.isLoading && prov.transactions.isEmpty
                    ? const Center(child: CircularProgressIndicator())
                    : RefreshIndicator(
                        onRefresh: prov.loadTransactions,
                        child: prov.transactions.isEmpty
                            ? _emptyState()
                            : _buildGroupedList(context, prov),
                      ),
              ),
            ],
          );
        },
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: () => _openForm(context),
        icon: const Icon(Icons.add),
        label: const Text('Tambah'),
      ),
    );
  }

  // Ringkasan di field: uang masuk, uang keluar, dan saldo.
  Widget _summary(TransactionProvider prov) {
    Widget item(String label, double value, {bool signed = true}) {
      return Expanded(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              label,
              style: WargaType.style(14, 400, 1.4, color: Warna.onFieldMuted),
            ),
            const SizedBox(height: 2),
            FittedBox(
              fit: BoxFit.scaleDown,
              alignment: Alignment.centerLeft,
              child: Amount(
                value,
                size: AmountSize.note,
                signed: signed,
                color: Warna.onField,
              ),
            ),
          ],
        ),
      );
    }

    return Row(
      children: [
        item('Uang masuk', prov.totalIncome),
        const SizedBox(width: 12),
        item('Uang keluar', -prov.totalExpense),
        const SizedBox(width: 12),
        item('Saldo', prov.balance, signed: false),
      ],
    );
  }

  Widget _emptyState() {
    return ListView(
      // ListView agar tetap bisa di-pull-to-refresh walau kosong.
      padding: const EdgeInsets.fromLTRB(16, 32, 16, 16),
      children: [
        Text('Belum ada transaksi.', style: WargaType.titleSmall),
        const SizedBox(height: 4),
        Text(
          'Tekan tombol "Tambah" untuk mulai mencatat, atau ketik di menu Catat.',
          style: WargaType.meta,
        ),
      ],
    );
  }

  // Daftar transaksi dikelompokkan per tanggal, dengan total harian.
  Widget _buildGroupedList(BuildContext context, TransactionProvider prov) {
    final Map<String, List<TransactionModel>> grouped = {};
    for (final t in prov.transactions) {
      grouped.putIfAbsent(t.date, () => []).add(t);
    }
    final dates = grouped.keys.toList()..sort((a, b) => b.compareTo(a));

    return ListView.builder(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 96),
      itemCount: dates.length,
      itemBuilder: (context, i) {
        final date = dates[i];
        final items = grouped[date]!;
        final dayTotal = items.fold<double>(
          0,
          (s, t) => s + (t.isIncome ? t.amount : -t.amount),
        );
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(4, 16, 4, 8),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.baseline,
                textBaseline: TextBaseline.alphabetic,
                children: [
                  Expanded(
                    child: Semantics(
                      header: true,
                      child: Text(
                        Formatter.hari(date),
                        style: WargaType.bodyStrong,
                      ),
                    ),
                  ),
                  Amount(
                    dayTotal,
                    size: AmountSize.note,
                    signed: true,
                    color: dayTotal < 0
                        ? Warna.expense
                        : (dayTotal > 0 ? Warna.income : Warna.inkMuted),
                  ),
                ],
              ),
            ),
            LedgerSheet(
              children: [
                for (final t in items)
                  TransactionTile(
                    trx: t,
                    showDate: false,
                    onTap: () => _openForm(context, existing: t),
                    onDelete: () => _confirmDelete(context, t),
                  ),
              ],
            ),
          ],
        );
      },
    );
  }
}
