import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../models/categories.dart';
import '../providers/auth_provider.dart';
import '../providers/settings_provider.dart';
import '../providers/transaction_provider.dart';
import '../utils/app_colors.dart';
import '../utils/formatter.dart';
import '../widgets/transaction_tile.dart';

// Layar Dashboard — ringkasan keuangan + transaksi terbaru.
// Data sudah live dari SQLite (lewat TransactionProvider).
// Grafik kategori (fl_chart) ditambahkan pada Fase 5.
class DashboardScreen extends StatelessWidget {
  const DashboardScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().currentUser;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Dashboard'),
        backgroundColor: AppColors.emerald,
        foregroundColor: Colors.white,
      ),
      body: Consumer2<TransactionProvider, SettingsProvider>(
        builder: (context, prov, settings, _) {
          if (prov.isLoading && prov.transactions.isEmpty) {
            return const Center(child: CircularProgressIndicator());
          }
          return RefreshIndicator(
            onRefresh: prov.loadTransactions,
            child: ListView(
              padding: const EdgeInsets.all(16),
              children: [
                // Sapaan ke pemilik usaha
                Text(
                  'Halo, ${user?.name ?? 'Juragan'} 👋',
                  style: const TextStyle(
                      fontSize: 18, fontWeight: FontWeight.bold),
                ),
                if ((user?.shopName ?? '').isNotEmpty)
                  Text(user!.shopName,
                      style: TextStyle(color: AppColors.subtleText(context))),
                const SizedBox(height: 16),

                _balanceCard(prov),
                const SizedBox(height: 12),

                Row(
                  children: [
                    Expanded(
                      child: _metricCard(context, 'Pemasukan',
                          prov.totalIncome, Icons.arrow_downward,
                          AppColors.emerald),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: _metricCard(context, 'Pengeluaran',
                          prov.totalExpense, Icons.arrow_upward,
                          AppColors.red),
                    ),
                  ],
                ),
                const SizedBox(height: 16),

                _targetCard(context, prov, settings),
                const SizedBox(height: 16),

                _categoryChart(context, prov),
                const SizedBox(height: 16),

                const Text('Transaksi Terbaru',
                    style:
                        TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
                const SizedBox(height: 8),
                if (prov.transactions.isEmpty)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 24),
                    child: Center(
                      child: Text('Belum ada transaksi.',
                          style: TextStyle(color: AppColors.subtleText(context))),
                    ),
                  )
                else
                  // Tampilkan maksimal 5 transaksi terakhir (tanpa tombol hapus).
                  ...prov.transactions
                      .take(5)
                      .map((t) => TransactionTile(trx: t, showDelete: false)),
              ],
            ),
          );
        },
      ),
    );
  }

  // Kartu saldo total (hero card dengan gradien).
  Widget _balanceCard(TransactionProvider prov) {
    return Container(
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
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text('Saldo Saat Ini',
              style: TextStyle(color: Colors.white70)),
          const SizedBox(height: 6),
          Text(
            Formatter.rupiah(prov.balance),
            style: const TextStyle(
              color: Colors.white,
              fontSize: 30,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 8),
          Text('${prov.transactions.length} transaksi tercatat',
              style: const TextStyle(color: Colors.white70, fontSize: 12)),
        ],
      ),
    );
  }

  // Kartu metrik kecil (pemasukan / pengeluaran).
  Widget _metricCard(BuildContext context, String label, double value,
      IconData icon, Color color) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.10),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: color),
          const SizedBox(height: 8),
          Text(label,
              style:
                  TextStyle(color: AppColors.subtleText(context), fontSize: 12)),
          const SizedBox(height: 2),
          Text(
            Formatter.rupiah(value),
            style: TextStyle(color: color, fontWeight: FontWeight.bold),
          ),
        ],
      ),
    );
  }

  // Kartu progres target keuntungan harian.
  Widget _targetCard(BuildContext context, TransactionProvider prov,
      SettingsProvider settings) {
    final now = DateTime.now();
    final todayIso =
        '${now.year.toString().padLeft(4, '0')}-${now.month.toString().padLeft(2, '0')}-${now.day.toString().padLeft(2, '0')}';

    // Keuntungan hari ini = pemasukan - pengeluaran (khusus tanggal hari ini).
    double labaHariIni = 0;
    for (final t in prov.transactions.where((t) => t.date == todayIso)) {
      labaHariIni += t.isIncome ? t.amount : -t.amount;
    }
    final target = settings.targetLaba;
    final progress =
        target <= 0 ? 0.0 : (labaHariIni / target).clamp(0.0, 1.0);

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
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              const Text('Target Keuntungan Hari Ini',
                  style: TextStyle(fontWeight: FontWeight.bold)),
              Text('${(progress * 100).toStringAsFixed(0)}%',
                  style: const TextStyle(
                      color: AppColors.emerald, fontWeight: FontWeight.bold)),
            ],
          ),
          const SizedBox(height: 10),
          ClipRRect(
            borderRadius: BorderRadius.circular(8),
            child: LinearProgressIndicator(
              value: progress,
              minHeight: 10,
              backgroundColor: AppColors.track(context),
              valueColor:
                  const AlwaysStoppedAnimation<Color>(AppColors.emerald),
            ),
          ),
          const SizedBox(height: 8),
          Text(
            '${Formatter.rupiah(labaHariIni)} / ${Formatter.rupiah(target)}',
            style: TextStyle(color: AppColors.subtleText(context), fontSize: 12),
          ),
        ],
      ),
    );
  }

  // Warna untuk irisan diagram (dipakai berurutan per kategori).
  static const List<Color> _sliceColors = [
    AppColors.emerald,
    AppColors.teal,
    Color(0xFFF59E0B), // amber
    Color(0xFF6366F1), // indigo
    AppColors.red,
    Color(0xFF8B5CF6), // violet
    Color(0xFF0EA5E9), // sky
  ];

  // Grafik komposisi PENGELUARAN per kategori (PieChart dari fl_chart).
  // Membantu pemilik usaha melihat ke mana uang paling banyak keluar.
  Widget _categoryChart(BuildContext context, TransactionProvider prov) {
    // Akumulasi total per kategori (khusus pengeluaran).
    final Map<String, double> totals = {};
    for (final t in prov.transactions.where((t) => !t.isIncome)) {
      totals[t.category] = (totals[t.category] ?? 0) + t.amount;
    }
    final entries = totals.entries.toList()
      ..sort((a, b) => b.value.compareTo(a.value));
    final grandTotal = entries.fold<double>(0, (s, e) => s + e.value);

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.card(context),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.cardBorder(context)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.pie_chart, color: AppColors.emerald, size: 20),
              const SizedBox(width: 8),
              const Text('Komposisi Pengeluaran',
                  style: TextStyle(fontWeight: FontWeight.bold)),
            ],
          ),
          const SizedBox(height: 12),
          if (entries.isEmpty)
            // Belum ada pengeluaran -> tampilkan keadaan kosong.
            SizedBox(
              height: 100,
              child: Center(
                child: Text('Belum ada pengeluaran untuk ditampilkan.',
                    style: TextStyle(color: AppColors.subtleText(context))),
              ),
            )
          else
            Row(
              children: [
                // Diagram donat.
                SizedBox(
                  width: 130,
                  height: 130,
                  child: PieChart(
                    PieChartData(
                      sectionsSpace: 2,
                      centerSpaceRadius: 30,
                      sections: [
                        for (int i = 0; i < entries.length; i++)
                          PieChartSectionData(
                            value: entries[i].value,
                            color: _sliceColors[i % _sliceColors.length],
                            radius: 40,
                            title: grandTotal == 0
                                ? ''
                                : '${(entries[i].value / grandTotal * 100).toStringAsFixed(0)}%',
                            titleStyle: const TextStyle(
                              color: Colors.white,
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                            ),
                          ),
                      ],
                    ),
                  ),
                ),
                const SizedBox(width: 16),
                // Legenda kategori + nominal.
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      for (int i = 0; i < entries.length; i++)
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 3),
                          child: Row(
                            children: [
                              Container(
                                width: 12,
                                height: 12,
                                decoration: BoxDecoration(
                                  color:
                                      _sliceColors[i % _sliceColors.length],
                                  borderRadius: BorderRadius.circular(3),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  Categories.label(entries[i].key),
                                  style: const TextStyle(fontSize: 12),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                              Text(
                                Formatter.rupiah(entries[i].value),
                                style: const TextStyle(
                                    fontSize: 12,
                                    fontWeight: FontWeight.w600),
                              ),
                            ],
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
        ],
      ),
    );
  }
}
