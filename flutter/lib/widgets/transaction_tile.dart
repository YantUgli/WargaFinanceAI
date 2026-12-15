import 'package:flutter/material.dart';

import '../models/categories.dart';
import '../models/transaction.dart';
import '../theme/warga_theme.dart';
import '../utils/formatter.dart';
import 'amount.dart';

// Satu baris buku kas. Dipakai di dalam LedgerSheet (lembar putih + garis
// pemisah). Bisa diketuk untuk edit dan punya tombol hapus.
// Nominal selalu membawa tanda, kata, dan warna: +/− , uang masuk/keluar,
// hijau/merah.
class TransactionTile extends StatelessWidget {
  final TransactionModel trx;
  final VoidCallback? onTap;
  final VoidCallback? onDelete;
  // Sembunyikan tombol hapus saat tile dipakai di Dashboard (mode ringkasan).
  final bool showDelete;
  // Tampilkan tanggal di baris meta (dimatikan saat sudah dikelompokkan per hari).
  final bool showDate;

  const TransactionTile({
    super.key,
    required this.trx,
    this.onTap,
    this.onDelete,
    this.showDelete = true,
    this.showDate = true,
  });

  @override
  Widget build(BuildContext context) {
    final income = trx.isIncome;
    final color = income ? Warna.income : Warna.expense;
    final title = trx.note.isEmpty ? Categories.label(trx.category) : trx.note;
    final meta = [
      Categories.label(trx.category),
      if (showDate) Formatter.tanggal(trx.date),
    ].join(' · ');

    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: EdgeInsets.fromLTRB(16, 12, showDelete ? 4 : 16, 12),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Text(
                          title,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: WargaType.bodyStrong,
                        ),
                      ),
                      const SizedBox(width: 12),
                      Amount(
                        income ? trx.amount : -trx.amount,
                        signed: true,
                        color: color,
                      ),
                    ],
                  ),
                  const SizedBox(height: 2),
                  Text.rich(
                    TextSpan(
                      children: [
                        TextSpan(
                          text: income ? 'Uang masuk' : 'Uang keluar',
                          style: WargaType.label.copyWith(color: color),
                        ),
                        TextSpan(text: ' · $meta'),
                      ],
                    ),
                    style: WargaType.meta,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
            if (showDelete)
              IconButton(
                icon: const Icon(Icons.delete_outline),
                tooltip: 'Hapus',
                onPressed: onDelete,
              ),
          ],
        ),
      ),
    );
  }
}

// Lembar putih berisi beberapa baris, dipisah garis tipis.
class LedgerSheet extends StatelessWidget {
  const LedgerSheet({super.key, required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return Card(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          for (int i = 0; i < children.length; i++) ...[
            if (i > 0) const Divider(indent: 16, endIndent: 16),
            children[i],
          ],
        ],
      ),
    );
  }
}
