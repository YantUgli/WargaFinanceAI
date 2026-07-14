import 'dart:io';

import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';

import '../models/user.dart';
import '../providers/auth_provider.dart';
import '../services/feedback_service.dart';
import '../utils/app_colors.dart';

// Layar Edit Profil — mengubah nama, nama usaha, dan FOTO PROFIL.
// Foto profil memakai image_picker (multimedia: Image) yang mengambil gambar
// dari galeri atau kamera; path-nya disimpan ke kolom photo_path pada SQLite.
class EditProfileScreen extends StatefulWidget {
  const EditProfileScreen({super.key});

  @override
  State<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends State<EditProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  final _picker = ImagePicker();

  late final TextEditingController _nameCtrl;
  late final TextEditingController _shopCtrl;
  String? _photoPath; // path foto terpilih (lokal)
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    final user = context.read<AuthProvider>().currentUser;
    _nameCtrl = TextEditingController(text: user?.name ?? '');
    _shopCtrl = TextEditingController(text: user?.shopName ?? '');
    _photoPath = user?.photoPath;
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _shopCtrl.dispose();
    super.dispose();
  }

  // Ambil gambar dari sumber tertentu (galeri / kamera) lewat image_picker.
  Future<void> _pickImage(ImageSource source) async {
    try {
      final XFile? picked = await _picker.pickImage(
        source: source,
        maxWidth: 800, // kompres ringan agar hemat memori
        imageQuality: 85,
      );
      if (picked != null) {
        setState(() => _photoPath = picked.path);
      }
    } catch (_) {
      if (!mounted) return;
      FeedbackService.instance.info('Tidak dapat mengakses gambar');
    }
  }

  // Tampilkan pilihan sumber foto (galeri / kamera) lewat bottom sheet.
  void _showPickerOptions() {
    showModalBottomSheet(
      context: context,
      builder: (ctx) => SafeArea(
        child: Wrap(
          children: [
            ListTile(
              leading: const Icon(Icons.photo_library, color: AppColors.emerald),
              title: const Text('Pilih dari Galeri'),
              onTap: () {
                Navigator.pop(ctx);
                _pickImage(ImageSource.gallery);
              },
            ),
            ListTile(
              leading: const Icon(Icons.camera_alt, color: AppColors.emerald),
              title: const Text('Ambil Foto (Kamera)'),
              onTap: () {
                Navigator.pop(ctx);
                _pickImage(ImageSource.camera);
              },
            ),
            if (_photoPath != null)
              ListTile(
                leading: const Icon(Icons.delete_outline, color: AppColors.red),
                title: const Text('Hapus Foto'),
                onTap: () {
                  Navigator.pop(ctx);
                  setState(() => _photoPath = null);
                },
              ),
          ],
        ),
      ),
    );
  }

  Future<void> _save() async {
    if (!_formKey.currentState!.validate()) return;

    final auth = context.read<AuthProvider>();
    final current = auth.currentUser!;
    final updated = current.copyWith(
      name: _nameCtrl.text.trim(),
      shopName: _shopCtrl.text.trim(),
      // Bisa null bila foto dihapus -> gunakan flag agar copyWith menerima null.
    );
    // copyWith tidak menimpa photoPath dengan null secara default, jadi kita
    // buat objek final secara eksplisit untuk menampung foto (boleh null).
    final finalUser = UserModel(
      id: updated.id,
      name: updated.name,
      email: updated.email,
      password: updated.password,
      shopName: updated.shopName,
      photoPath: _photoPath,
    );

    setState(() => _saving = true);
    await auth.updateProfile(finalUser);
    if (!mounted) return;
    setState(() => _saving = false);

    FeedbackService.instance.info('Profil berhasil diperbarui');
    Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) {
    final hasPhoto = _photoPath != null && File(_photoPath!).existsSync();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Edit Profil'),
        backgroundColor: AppColors.emerald,
        foregroundColor: Colors.white,
      ),
      body: Form(
        key: _formKey,
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            // Foto profil (dapat diketuk untuk mengganti).
            Center(
              child: Stack(
                children: [
                  CircleAvatar(
                    radius: 56,
                    backgroundColor: AppColors.emerald.withValues(alpha: 0.12),
                    backgroundImage:
                        hasPhoto ? FileImage(File(_photoPath!)) : null,
                    child: hasPhoto
                        ? null
                        : const Icon(Icons.person,
                            size: 60, color: AppColors.emerald),
                  ),
                  // Tombol kamera kecil di pojok.
                  Positioned(
                    right: 0,
                    bottom: 0,
                    child: InkWell(
                      onTap: _showPickerOptions,
                      child: Container(
                        padding: const EdgeInsets.all(8),
                        decoration: const BoxDecoration(
                          color: AppColors.emerald,
                          shape: BoxShape.circle,
                        ),
                        child: const Icon(Icons.camera_alt,
                            color: Colors.white, size: 18),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 8),
            Center(
              child: TextButton(
                onPressed: _showPickerOptions,
                child: const Text('Ganti Foto Profil'),
              ),
            ),
            const SizedBox(height: 16),

            // Nama pemilik
            TextFormField(
              controller: _nameCtrl,
              decoration: const InputDecoration(
                labelText: 'Nama',
                prefixIcon: Icon(Icons.person_outline),
                border: OutlineInputBorder(),
              ),
              validator: (v) =>
                  (v == null || v.trim().isEmpty) ? 'Nama wajib diisi' : null,
            ),
            const SizedBox(height: 16),

            // Nama usaha
            TextFormField(
              controller: _shopCtrl,
              decoration: const InputDecoration(
                labelText: 'Nama Usaha',
                prefixIcon: Icon(Icons.storefront),
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 28),

            SizedBox(
              width: double.infinity,
              child: FilledButton.icon(
                style: FilledButton.styleFrom(
                  backgroundColor: AppColors.emerald,
                  padding: const EdgeInsets.symmetric(vertical: 14),
                ),
                onPressed: _saving ? null : _save,
                icon: _saving
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                            strokeWidth: 2, color: Colors.white),
                      )
                    : const Icon(Icons.save),
                label: Text(_saving ? 'Menyimpan…' : 'Simpan Perubahan'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
