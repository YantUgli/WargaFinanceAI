import 'package:intl/intl.dart';

// Kumpulan helper untuk memformat angka & tanggal agar tampil rapi.
// Dipakai berulang di banyak layar (riwayat, dashboard, dll).
class Formatter {
  // Format mata uang Rupiah: 20000 -> "Rp 20.000"
  static final NumberFormat _rupiah = NumberFormat.currency(
    locale: 'id_ID',
    symbol: 'Rp ',
    decimalDigits: 0,
  );

  static String rupiah(num value) => _rupiah.format(value);

  // Angka tanpa simbol dan tanpa tanda: -15000 -> "15.000" (dipakai widget Amount)
  static final NumberFormat _angka = NumberFormat.decimalPattern('id_ID');

  static String angka(num value) => _angka.format(value.abs().round());

  // Tanggal lengkap: "2026-06-30" -> "30 Juni 2026"
  static String tanggal(String isoDate) {
    try {
      return DateFormat('d MMMM yyyy', 'id_ID').format(DateTime.parse(isoDate));
    } catch (_) {
      return isoDate;
    }
  }

  // Tanggal + hari untuk header grup: "2026-06-30" -> "Selasa, 30 Jun 2026"
  static String hari(String isoDate) {
    try {
      return DateFormat(
        'EEEE, d MMM yyyy',
        'id_ID',
      ).format(DateTime.parse(isoDate));
    } catch (_) {
      return isoDate;
    }
  }
}
