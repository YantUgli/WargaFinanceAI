// Model data pengguna untuk fitur Login & Profil.
// Disimpan di tabel `users` pada SQLite (di-seed dengan akun demo).
class UserModel {
  final int? id;
  final String name; // nama pemilik usaha
  final String email;
  final String password; // plain text — hanya untuk keperluan demo UAS
  final String shopName; // nama warung/usaha
  final String? photoPath; // path foto profil lokal (diisi pada Fase 5)

  const UserModel({
    this.id,
    required this.name,
    required this.email,
    required this.password,
    required this.shopName,
    this.photoPath,
  });

  // Konversi objek -> baris tabel (untuk insert/update).
  Map<String, dynamic> toMap() => {
        'id': id,
        'name': name,
        'email': email,
        'password': password,
        'shop_name': shopName,
        'photo_path': photoPath,
      };

  // Konversi baris tabel -> objek.
  factory UserModel.fromMap(Map<String, dynamic> map) => UserModel(
        id: map['id'] as int?,
        name: (map['name'] as String?) ?? '',
        email: (map['email'] as String?) ?? '',
        password: (map['password'] as String?) ?? '',
        shopName: (map['shop_name'] as String?) ?? '',
        photoPath: map['photo_path'] as String?,
      );

  // Salin sebagian field (dipakai saat edit profil).
  UserModel copyWith({
    String? name,
    String? email,
    String? password,
    String? shopName,
    String? photoPath,
  }) =>
      UserModel(
        id: id,
        name: name ?? this.name,
        email: email ?? this.email,
        password: password ?? this.password,
        shopName: shopName ?? this.shopName,
        photoPath: photoPath ?? this.photoPath,
      );
}
