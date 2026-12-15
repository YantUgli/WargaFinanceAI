import 'package:flutter/material.dart';

// Daftar kategori transaksi (mengikuti logika dari Warga Finance AI versi web)
// beserta label tampilan Bahasa Indonesia, ikon, dan warnanya.
class Categories {
  // Kategori untuk pemasukan (income)
  static const List<String> income = [
    'penjualan',
    'keuntungan',
    'modal_masuk',
    'lain_lain',
  ];

  // Kategori untuk pengeluaran (expense)
  static const List<String> expense = [
    'bahan_baku',
    'operasional',
    'pribadi',
    'kerugian',
    'lain_lain',
  ];

  // Label yang ditampilkan ke pengguna. Must stay identical to
  // CATEGORY_LABELS in frontend/lib/ledger.ts (one label per key, so
  // lain_lain reads the same for income and expense).
  static const Map<String, String> _labels = {
    'penjualan': 'Penjualan Barang',
    'keuntungan': 'Keuntungan Tambahan',
    'modal_masuk': 'Suntikan Dana Modal',
    // Legacy key kept by the web; only used to label old data.
    'prive': 'Ambil Pribadi (Prive)',
    'bahan_baku': 'Bahan Baku Kulakan',
    'operasional': 'Biaya Operasional',
    'pribadi': 'Pengeluaran Pribadi',
    'kerugian': 'Kerugian Barang',
    'lain_lain': 'Lain-Lain Usaha',
  };

  /// Exposed for tests that compare against the web label map.
  static Map<String, String> get labels => _labels;

  // Ikon per kategori (komponen multimedia: Icon)
  static const Map<String, IconData> _icons = {
    'penjualan': Icons.storefront,
    'keuntungan': Icons.trending_up,
    'modal_masuk': Icons.savings,
    'bahan_baku': Icons.inventory_2,
    'operasional': Icons.local_shipping,
    'pribadi': Icons.person,
    'kerugian': Icons.trending_down,
    'lain_lain': Icons.category,
  };

  static String label(String key) => _labels[key] ?? key;
  static IconData icon(String key) => _icons[key] ?? Icons.category;
}
