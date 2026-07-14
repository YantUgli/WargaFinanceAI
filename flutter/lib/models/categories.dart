import 'package:flutter/material.dart';

// Daftar kategori transaksi (mengikuti logika dari Warga Finance AI versi web)
// beserta label tampilan Bahasa Indonesia, ikon, dan warnanya.
class Categories {
  // Kategori untuk pemasukan (income)
  static const List<String> income = ['penjualan', 'keuntungan', 'lain_lain'];

  // Kategori untuk pengeluaran (expense)
  static const List<String> expense = [
    'bahan_baku',
    'operasional',
    'pribadi',
    'kerugian',
    'lain_lain',
  ];

  // Label yang ditampilkan ke pengguna
  static const Map<String, String> _labels = {
    'penjualan': 'Penjualan',
    'keuntungan': 'Keuntungan',
    'bahan_baku': 'Bahan Baku',
    'operasional': 'Operasional',
    'pribadi': 'Pribadi',
    'kerugian': 'Kerugian',
    'lain_lain': 'Lain-lain',
  };

  // Ikon per kategori (komponen multimedia: Icon)
  static const Map<String, IconData> _icons = {
    'penjualan': Icons.storefront,
    'keuntungan': Icons.trending_up,
    'bahan_baku': Icons.inventory_2,
    'operasional': Icons.local_shipping,
    'pribadi': Icons.person,
    'kerugian': Icons.trending_down,
    'lain_lain': Icons.category,
  };

  static String label(String key) => _labels[key] ?? key;
  static IconData icon(String key) => _icons[key] ?? Icons.category;
}
