import 'package:flutter/material.dart';

import '../models/categories.dart';
import '../models/transaction.dart';
import '../utils/formatter.dart';

// Kartu/baris untuk menampilkan satu transaksi di daftar Riwayat.
// Bisa di-tap untuk edit dan punya tombol hapus.
class TransactionTile extends StatelessWidget {
  final TransactionModel trx;
  final VoidCallback? onTap;
  final VoidCallback? onDelete;
  // Sembunyikan tombol hapus saat tile dipakai di Dashboard (mode ringkasan).
  final bool showDelete;

  const TransactionTile({
    super.key,
    required this.trx,
    this.onTap,
    this.onDelete,
    this.showDelete = true,
  });

  @override
  Widget build(BuildContext context) {
    final income = trx.isIncome;
    // Hijau untuk pemasukan, merah untuk pengeluaran
    final color = income ? const Color(0xFF059669) : const Color(0xFFDC2626);

    return Card(
      margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
      elevation: 1,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
      child: ListTile(
        onTap: onTap,
        leading: CircleAvatar(
          backgroundColor: color.withValues(alpha: 0.12),
          child: Icon(Categories.icon(trx.category), color: color),
        ),
        title: Text(
          trx.note.isEmpty ? Categories.label(trx.category) : trx.note,
          maxLines: 1,
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(fontWeight: FontWeight.w600),
        ),
        subtitle: Text('${Categories.label(trx.category)} • ${Formatter.tanggal(trx.date)}'),
        trailing: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              '${income ? '+' : '-'} ${Formatter.rupiah(trx.amount)}',
              style: TextStyle(color: color, fontWeight: FontWeight.bold),
            ),
            if (showDelete)
              IconButton(
                icon: const Icon(Icons.delete_outline, color: Colors.grey),
                tooltip: 'Hapus',
                onPressed: onDelete,
              ),
          ],
        ),
      ),
    );
  }
}
