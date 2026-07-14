import 'package:flutter/material.dart';

// Palet warna utama aplikasi (konsisten dengan tema Warga Finance AI versi web).
class AppColors {
  static const Color emerald = Color(0xFF059669); // warna utama
  static const Color teal = Color(0xFF14B8A6); // aksen gradien
  static const Color red = Color(0xFFDC2626); // pengeluaran / hapus
  static const Color bg = Color(0xFFF1F5F9); // latar layar (mode terang)

  // ===== Warna ADAPTIF (otomatis menyesuaikan mode terang/gelap) =====
  // Dipakai agar kartu & teks tetap terbaca saat Mode Gelap aktif.
  static bool _isDark(BuildContext c) =>
      Theme.of(c).brightness == Brightness.dark;

  // Latar kartu (putih di terang, slate gelap di gelap).
  static Color card(BuildContext c) =>
      _isDark(c) ? const Color(0xFF1E293B) : Colors.white;

  // Garis tepi kartu.
  static Color cardBorder(BuildContext c) =>
      _isDark(c) ? const Color(0xFF334155) : const Color(0xFFE2E8F0);

  // Teks utama (judul/nilai penting).
  static Color primaryText(BuildContext c) =>
      _isDark(c) ? const Color(0xFFE2E8F0) : Colors.black87;

  // Teks sekunder (label/keterangan).
  static Color subtleText(BuildContext c) =>
      _isDark(c) ? const Color(0xFF94A3B8) : const Color(0xFF64748B);

  // Latar track (mis. di belakang progress bar).
  static Color track(BuildContext c) =>
      _isDark(c) ? const Color(0xFF334155) : const Color(0xFFE5E7EB);
}
