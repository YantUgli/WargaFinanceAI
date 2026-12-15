import 'package:flutter/material.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:provider/provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'models/user.dart';
import 'providers/auth_provider.dart';
import 'providers/education_provider.dart';
import 'providers/settings_provider.dart';
import 'providers/transaction_provider.dart';
import 'screens/home_screen.dart';
import 'screens/login_screen.dart';
import 'services/db_service.dart';
import 'theme/warga_theme.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  // Inisialisasi data lokal Indonesia untuk format tanggal (intl).
  await initializeDateFormatting('id_ID', null);

  // Muat penyimpanan permanen (pengaturan + sesi login).
  final prefs = await SharedPreferences.getInstance();

  // Pulihkan sesi login tersimpan (auto-login): bila ada id user yang
  // tersimpan, ambil datanya dari SQLite agar langsung masuk ke Home.
  UserModel? savedUser;
  final savedId = prefs.getInt('auth_user_id');
  if (savedId != null) {
    savedUser = await DbService.instance.getUserById(savedId);
  }

  runApp(MyApp(prefs: prefs, initialUser: savedUser));
}

class MyApp extends StatelessWidget {
  const MyApp({super.key, required this.prefs, this.initialUser});

  final SharedPreferences prefs;
  final UserModel? initialUser;

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        // Status login pengguna (sesi dipulihkan dari prefs bila ada).
        ChangeNotifierProvider(
          create: (_) => AuthProvider(prefs: prefs, initialUser: initialUser),
        ),
        // Pengaturan aplikasi (BASE_URL, target) — tersimpan permanen.
        ChangeNotifierProvider(create: (_) => SettingsProvider(prefs)),
        // Data transaksi (langsung dimuat dari SQLite saat dibuat).
        ChangeNotifierProvider(
          create: (_) => TransactionProvider()..loadTransactions(),
        ),
        // Materi Belajar (aset JSON) + kuis yang sudah lulus per pengguna.
        ChangeNotifierProxyProvider<AuthProvider, EducationProvider>(
          create: (_) => EducationProvider(prefs)..loadModules(),
          update: (_, auth, education) =>
              education!..bindUser(auth.currentUser?.email),
        ),
      ],
      // Tema "Warna Uang", selalu terang (warung selalu terang; lihat DESIGN.md).
      child: MaterialApp(
        title: 'WargaFinance AI',
        debugShowCheckedModeBanner: false,
        theme: WargaTheme.base,
        themeMode: ThemeMode.light,
        home: const AuthGate(),
      ),
    );
  }
}

// Penjaga rute: tampilkan Home bila sudah login, selain itu tampilkan Login.
class AuthGate extends StatelessWidget {
  const AuthGate({super.key});

  @override
  Widget build(BuildContext context) {
    final isLoggedIn = context.watch<AuthProvider>().isLoggedIn;
    return isLoggedIn ? const HomeScreen() : const LoginScreen();
  }
}
