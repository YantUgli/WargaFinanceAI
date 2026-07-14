import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';

// Provider untuk pengaturan aplikasi (menu Setting).
// Nilai disimpan PERMANEN di shared_preferences, jadi tidak reset
// saat aplikasi ditutup-buka.
class SettingsProvider extends ChangeNotifier {
  // Kunci penyimpanan di shared_preferences.
  static const _kBaseUrl = 'base_url';
  static const _kTargetLaba = 'target_laba';
  static const _kDarkMode = 'dark_mode';

  final SharedPreferences _prefs;

  // Muat nilai tersimpan saat dibuat; pakai default bila belum ada.
  SettingsProvider(this._prefs) {
    _baseUrl = _prefs.getString(_kBaseUrl) ?? _baseUrl;
    _targetLaba = _prefs.getDouble(_kTargetLaba) ?? _targetLaba;
    _darkMode = _prefs.getBool(_kDarkMode) ?? _darkMode;
  }

  // Alamat backend Next.js untuk fitur Chat AI (dipakai penuh di Fase 4).
  // Default 10.0.2.2 = alamat localhost komputer dari emulator Android.
  String _baseUrl = 'http://10.0.2.2:3000';
  String get baseUrl => _baseUrl;

  // Target keuntungan harian (default Rp 350.000) — dipakai di Dashboard.
  double _targetLaba = 350000;
  double get targetLaba => _targetLaba;

  // Mode gelap/terang.
  bool _darkMode = false;
  bool get darkMode => _darkMode;
  ThemeMode get themeMode => _darkMode ? ThemeMode.dark : ThemeMode.light;

  void setBaseUrl(String url) {
    _baseUrl = url.trim();
    _prefs.setString(_kBaseUrl, _baseUrl); // simpan permanen
    notifyListeners();
  }

  void setTargetLaba(double value) {
    _targetLaba = value;
    _prefs.setDouble(_kTargetLaba, value); // simpan permanen
    notifyListeners();
  }

  void toggleDarkMode(bool value) {
    _darkMode = value;
    _prefs.setBool(_kDarkMode, value); // simpan permanen
    notifyListeners();
  }
}
