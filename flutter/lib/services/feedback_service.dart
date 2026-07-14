import 'package:audioplayers/audioplayers.dart';
import 'package:fluttertoast/fluttertoast.dart';
import 'package:flutter/material.dart';

import '../models/transaction.dart';
import '../utils/app_colors.dart';
import '../utils/formatter.dart';

// Service pusat untuk umpan balik multimedia saat transaksi tersimpan:
// - Audio  : memutar efek suara "sukses" (assets/audio/success.wav).
// - Toast  : menampilkan notifikasi singkat (fluttertoast).
// Dibuat singleton agar AudioPlayer dipakai ulang (tidak membuat instance baru
// setiap kali simpan).
class FeedbackService {
  FeedbackService._();
  static final FeedbackService instance = FeedbackService._();

  final AudioPlayer _player = AudioPlayer();

  // Putar efek suara sukses. Kegagalan audio sengaja diabaikan agar tidak
  // mengganggu alur penyimpanan transaksi.
  Future<void> playSaveSound() async {
    try {
      // AssetSource memakai prefix 'assets/' -> file dimuat dari
      // assets/audio/success.wav.
      await _player.play(AssetSource('audio/success.wav'));
    } catch (_) {
      // abaikan: perangkat tanpa audio / aset gagal dimuat tetap lanjut.
    }
  }

  // Tampilkan toast konfirmasi transaksi tersimpan (hijau untuk pemasukan,
  // merah untuk pengeluaran).
  void showSavedToast(TransactionModel trx) {
    final income = trx.isIncome;
    final label = income ? 'Pemasukan' : 'Pengeluaran';
    Fluttertoast.showToast(
      msg: '✅ $label ${Formatter.rupiah(trx.amount)} tersimpan',
      toastLength: Toast.LENGTH_SHORT,
      gravity: ToastGravity.BOTTOM,
      backgroundColor: income ? AppColors.emerald : AppColors.red,
      textColor: Colors.white,
      fontSize: 14,
    );
  }

  // Gabungan: putar suara + tampilkan toast (dipanggil tiap kali transaksi
  // berhasil disimpan, baik dari Chat AI maupun form manual).
  Future<void> transactionSaved(TransactionModel trx) async {
    showSavedToast(trx);
    await playSaveSound();
  }

  // Toast umum (mis. setelah memperbarui profil).
  void info(String message) {
    Fluttertoast.showToast(
      msg: message,
      toastLength: Toast.LENGTH_SHORT,
      gravity: ToastGravity.BOTTOM,
      backgroundColor: AppColors.emerald,
      textColor: Colors.white,
      fontSize: 14,
    );
  }
}
