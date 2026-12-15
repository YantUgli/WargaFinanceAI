import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/categories.dart';
import '../providers/auth_provider.dart';
import '../providers/settings_provider.dart';
import '../providers/transaction_provider.dart';
import '../theme/warga_theme.dart';
import '../utils/ledger.dart';
import '../widgets/amount.dart';
import '../widgets/field_header.dart';
import '../widgets/lembar.dart';
import '../widgets/transaction_tile.dart';
import 'history_screen.dart';

// Layar Buku Kas (Dashboard): untung hari ini terhadap target di field ungu,
// lalu hitungan, uang keluar per kategori, dan catatan terbaru di atas kertas.
// Data live dari SQLite (lewat TransactionProvider).
class DashboardScreen extends StatelessWidget {
  const DashboardScreen({super.key});

  static String _todayIso() {
    final now = DateTime.now();
    return '${now.year.toString().padLeft(4, '0')}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';
  }

  // Riwayat dibuka sebagai layar tersendiri; rute baru ada di bawah
  // MaterialApp, jadi tema ungu Buku Kas dipasang lagi di sini.
  void _openHistory(BuildContext context) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (_) =>
            Theme(data: WargaTheme.bukukas, child: const HistoryScreen()),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().currentUser;

    return Scaffold(
      body: Consumer2<TransactionProvider, SettingsProvider>(
        builder: (context, prov, settings, _) {
          final todayIso = _todayIso();
          // Untung hari ini: modal masuk dan uang pribadi tidak ikut dihitung.
          final labaHariIni = computeTotals(
            prov.transactions.where((t) => t.date == todayIso),
          ).untungBersih;

          final subtitle = [
            if ((user?.shopName ?? '').isNotEmpty) user!.shopName,
            if ((user?.name ?? '').isNotEmpty) user!.name,
          ].join(' · ');

          return RefreshIndicator(
            onRefresh: prov.loadTransactions,
            child: ListView(
              padding: EdgeInsets.zero,
              children: [
                FieldHeader(
                  title: 'Buku Kas',
                  subtitle: subtitle,
                  child: Lembar(
                    label: 'Untung hari ini',
                    untung: labaHariIni,
                    target: settings.targetLaba,
                  ),
                ),
                if (prov.isLoading && prov.transactions.isEmpty)
                  const Padding(
                    padding: EdgeInsets.all(40),
                    child: Center(child: CircularProgressIndicator()),
                  )
                else
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 24, 16, 32),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        const SectionTitle('Semua catatan'),
                        _totals(prov),
                        const SizedBox(height: 32),
                        const SectionTitle('Uang keluar per kategori'),
                        _categoryBars(prov),
                        const SizedBox(height: 32),
                        const SectionTitle('Catatan terbaru'),
                        if (prov.transactions.isEmpty)
                          PaperSheet(
                            child: Text(
                              'Belum ada catatan. Buka menu Catat dan ketik, misalnya "laku 12 porsi 240rb".',
                              style: WargaType.meta,
                            ),
                          )
                        else
                          // Tampilkan maksimal 5 transaksi terakhir (tanpa tombol hapus).
                          LedgerSheet(
                            children: [
                              for (final t in prov.transactions.take(5))
                                TransactionTile(trx: t, showDelete: false),
                            ],
                          ),
                        const SizedBox(height: 12),
                        OutlinedButton.icon(
                          onPressed: () => _openHistory(context),
                          icon: const Icon(Icons.receipt_long_outlined),
                          label: const Text('Lihat semua riwayat'),
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          );
        },
      ),
    );
  }

  // Uang masuk, uang keluar, dan saldo: tanda, kata, dan warna selalu bersama.
  Widget _totals(TransactionProvider prov) {
    Widget row(String label, double value, {Color? color, bool signed = true}) {
      return Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        child: Row(
          children: [
            Expanded(
              child: Text(label, style: WargaType.body.copyWith(color: color)),
            ),
            Amount(value, signed: signed, color: color),
          ],
        ),
      );
    }

    return LedgerSheet(
      children: [
        row('Uang masuk', prov.totalIncome, color: Warna.income),
        row('Uang keluar', -prov.totalExpense, color: Warna.expense),
        row('Saldo', prov.balance, signed: false),
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
          child: Text(
            '${prov.transactions.length} catatan tersimpan di HP ini',
            style: WargaType.meta,
          ),
        ),
      ],
    );
  }

  // Batang 8px per kategori, mulai dari nol, diurutkan dari yang terbesar.
  Widget _categoryBars(TransactionProvider prov) {
    final Map<String, double> totals = {};
    for (final t in prov.transactions.where((t) => !t.isIncome)) {
      totals[t.category] = (totals[t.category] ?? 0) + t.amount;
    }
    final entries = totals.entries.toList()
      ..sort((a, b) => b.value.compareTo(a.value));

    if (entries.isEmpty) {
      return PaperSheet(
        child: Text(
          'Belum ada uang keluar untuk ditampilkan.',
          style: WargaType.meta,
        ),
      );
    }
    final max = entries.first.value;

    return PaperSheet(
      child: Column(
        children: [
          for (int i = 0; i < entries.length; i++) ...[
            if (i > 0) const SizedBox(height: 14),
            Row(
              crossAxisAlignment: CrossAxisAlignment.baseline,
              textBaseline: TextBaseline.alphabetic,
              children: [
                Expanded(
                  child: Text(
                    Categories.label(entries[i].key),
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: WargaType.label,
                  ),
                ),
                Amount(
                  -entries[i].value,
                  size: AmountSize.note,
                  color: Warna.expense,
                ),
              ],
            ),
            const SizedBox(height: 6),
            // Batang dekoratif: label dan nominal di atasnya sudah membawa informasinya
            ExcludeSemantics(
              child: Container(
                height: 8,
                decoration: BoxDecoration(
                  color: Warna.paperSunk,
                  borderRadius: BorderRadius.circular(4),
                ),
                alignment: Alignment.centerLeft,
                child: FractionallySizedBox(
                  widthFactor: max <= 0
                      ? 0
                      : (entries[i].value / max).clamp(0.0, 1.0),
                  child: Container(
                    decoration: BoxDecoration(
                      color: Warna.expense,
                      borderRadius: BorderRadius.circular(4),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
