import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../models/user.dart';
import '../services/db_service.dart';

// Provider untuk status autentikasi (login/logout).
// Sesi login disimpan PERMANEN (id user) di shared_preferences sehingga
// pengguna tetap masuk walau aplikasi ditutup-buka (auto-login).
class AuthProvider extends ChangeNotifier {
  // Kunci penyimpanan id user yang sedang login.
  static const _kUserId = 'auth_user_id';

  final DbService _db = DbService.instance;
  final SharedPreferences _prefs;

  // initialUser diisi di main() bila ada sesi tersimpan (auto-login).
  AuthProvider({required SharedPreferences prefs, UserModel? initialUser})
      // ignore: prefer_initializing_formals
      : _prefs = prefs,
        _user = initialUser;

  UserModel? _user;
  UserModel? get currentUser => _user;
  bool get isLoggedIn => _user != null;

  bool _isLoading = false;
  bool get isLoading => _isLoading;

  String? _error;
  String? get error => _error;

  // Verifikasi kredensial ke tabel users di SQLite.
  Future<bool> login(String email, String password) async {
    _isLoading = true;
    _error = null;
    notifyListeners();

    final user = await _db.login(email, password);

    _isLoading = false;
    if (user == null) {
      _error = 'Email atau password salah';
      notifyListeners();
      return false;
    }
    _user = user;
    // Simpan id user agar tetap login saat aplikasi dibuka lagi.
    if (user.id != null) {
      await _prefs.setInt(_kUserId, user.id!);
    }
    notifyListeners();
    return true;
  }

  // Keluar dari sesi (kembali ke layar Login). Hapus sesi tersimpan.
  Future<void> logout() async {
    _user = null;
    await _prefs.remove(_kUserId);
    notifyListeners();
  }

  // Perbarui data profil pengguna yang sedang login (dipakai Fase 5).
  Future<void> updateProfile(UserModel updated) async {
    await _db.updateUser(updated);
    _user = updated;
    notifyListeners();
  }
}
