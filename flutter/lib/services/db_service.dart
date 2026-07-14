import 'package:sqflite/sqflite.dart';
import 'package:path/path.dart';

import '../models/transaction.dart';
import '../models/user.dart';

// Service pusat untuk mengelola database lokal SQLite.
// Menangani pembuatan tabel `transactions` dan seluruh operasi CRUD
// (Create, Read, Update, Delete) — inilah inti penyimpanan data offline aplikasi.
class DbService {
  // Pola singleton: satu koneksi DB dipakai bersama di seluruh aplikasi.
  DbService._privateConstructor();
  static final DbService instance = DbService._privateConstructor();

  static Database? _database;

  static const String _dbName = 'wargafinance.db';
  // v2: menambahkan tabel `users` untuk fitur Login (Fase 3).
  static const int _dbVersion = 2;
  static const String tableTransactions = 'transactions';
  static const String tableUsers = 'users';

  // Ambil instance database (dibuka sekali, lalu di-cache).
  Future<Database> get database async {
    _database ??= await _initDatabase();
    return _database!;
  }

  // Buka file database; jika belum ada akan dibuat lewat onCreate.
  Future<Database> _initDatabase() async {
    final dbPath = await getDatabasesPath();
    final path = join(dbPath, _dbName);
    return await openDatabase(
      path,
      version: _dbVersion,
      onCreate: _onCreate,
      onUpgrade: _onUpgrade,
    );
  }

  // Membuat skema tabel saat database pertama kali dibuat.
  Future<void> _onCreate(Database db, int version) async {
    await db.execute('''
      CREATE TABLE $tableTransactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL,
        amount REAL NOT NULL,
        category TEXT NOT NULL,
        note TEXT,
        date TEXT NOT NULL
      )
    ''');
    await _createUsersTable(db);
    await _seedDemoUser(db);
  }

  // Migrasi skema saat versi DB naik (pengguna lama dari v1).
  Future<void> _onUpgrade(Database db, int oldVersion, int newVersion) async {
    if (oldVersion < 2) {
      await _createUsersTable(db);
      await _seedDemoUser(db);
    }
  }

  // Tabel pengguna untuk login.
  Future<void> _createUsersTable(Database db) async {
    await db.execute('''
      CREATE TABLE $tableUsers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        shop_name TEXT,
        photo_path TEXT
      )
    ''');
  }

  // Akun demo terverifikasi (login gratis) — sama seperti versi web.
  Future<void> _seedDemoUser(Database db) async {
    final map = const UserModel(
      name: 'Budi Santoso',
      email: 'budi@wargafinance.com',
      password: 'pass123',
      shopName: 'Warung Budi Jaya',
    ).toMap()
      ..remove('id');
    await db.insert(tableUsers, map);
  }

  // ===================== CRUD =====================

  // CREATE: simpan transaksi baru, kembalikan id yang dihasilkan.
  Future<int> insertTransaction(TransactionModel trx) async {
    final db = await database;
    // id dibuang agar SQLite mengisi otomatis (AUTOINCREMENT).
    final map = trx.toMap()..remove('id');
    return await db.insert(tableTransactions, map);
  }

  // READ: ambil semua transaksi, diurutkan dari tanggal terbaru.
  Future<List<TransactionModel>> getAllTransactions() async {
    final db = await database;
    final rows = await db.query(
      tableTransactions,
      orderBy: 'date DESC, id DESC',
    );
    return rows.map((r) => TransactionModel.fromMap(r)).toList();
  }

  // UPDATE: perbarui transaksi berdasarkan id.
  Future<int> updateTransaction(TransactionModel trx) async {
    final db = await database;
    return await db.update(
      tableTransactions,
      trx.toMap(),
      where: 'id = ?',
      whereArgs: [trx.id],
    );
  }

  // DELETE: hapus transaksi berdasarkan id.
  Future<int> deleteTransaction(int id) async {
    final db = await database;
    return await db.delete(
      tableTransactions,
      where: 'id = ?',
      whereArgs: [id],
    );
  }

  // ===================== AUTH (users) =====================

  // Verifikasi kredensial login terhadap tabel users.
  // Mengembalikan UserModel bila cocok, atau null bila tidak.
  Future<UserModel?> login(String email, String password) async {
    final db = await database;
    final rows = await db.query(
      tableUsers,
      where: 'email = ? AND password = ?',
      whereArgs: [email.trim().toLowerCase(), password],
      limit: 1,
    );
    if (rows.isEmpty) return null;
    return UserModel.fromMap(rows.first);
  }

  // READ: ambil pengguna berdasarkan id (dipakai untuk auto-login —
  // memulihkan sesi yang tersimpan saat aplikasi dibuka kembali).
  Future<UserModel?> getUserById(int id) async {
    final db = await database;
    final rows = await db.query(
      tableUsers,
      where: 'id = ?',
      whereArgs: [id],
      limit: 1,
    );
    if (rows.isEmpty) return null;
    return UserModel.fromMap(rows.first);
  }

  // UPDATE: perbarui data profil pengguna (dipakai saat edit profil).
  Future<int> updateUser(UserModel user) async {
    final db = await database;
    return await db.update(
      tableUsers,
      user.toMap(),
      where: 'id = ?',
      whereArgs: [user.id],
    );
  }
}
