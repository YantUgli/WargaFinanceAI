# WargaFinance AI — Panduan Build APK & Pasang ke HP

Aplikasi: **WargaFinance AI**
Project: `UAS_04SIFP012_BryantNanur` · Bryant Nanur — 04SIFP012
Application ID: `com.bryantnanur.uas_04sifp012_bryant_nanur`

---

## 1. Prasyarat (sekali saja)

- **Flutter SDK** (stable) sudah terpasang → cek: `flutter --version`
- **Android Studio** + **Android SDK** (untuk meng-compile APK & emulator).
- Setujui lisensi Android:
  ```bash
  flutter doctor --android-licenses
  ```
- Pastikan semua centang hijau:
  ```bash
  flutter doctor
  ```

> Catatan: APK **tidak bisa di-build** tanpa Android SDK. Bagian build di bawah
> dijalankan di komputer yang sudah terpasang Android Studio.

---

## 2. Ambil dependency

```bash
cd UAS_04SIFP012_BryantNanur
flutter pub get
```

## 3. (Opsional) Regenerasi ikon launcher

Ikon launcher sudah dibuat. Jika logo (`assets/icon/icon.png`) diganti, jalankan:

```bash
dart run flutter_launcher_icons
```

---

## 4. Build APK

### a. APK debug (cepat, untuk uji coba)
```bash
flutter build apk --debug
```

### b. APK release (untuk dikumpulkan / dipasang ke HP)
```bash
flutter build apk --release
```

> Build release ditandatangani dengan **debug key** (lihat
> `android/app/build.gradle.kts`) sehingga langsung bisa dipasang tanpa membuat
> keystore — cukup untuk keperluan UAS.

### Lokasi file APK hasil build
```
build/app/outputs/flutter-apk/app-release.apk
```
(untuk debug: `app-debug.apk`)

### (Opsional) APK lebih kecil per-arsitektur
```bash
flutter build apk --release --split-per-abi
```
Menghasilkan beberapa APK (arm64-v8a / armeabi-v7a / x86_64) yang lebih ringan.

---

## 5. Pasang ke HP

### Cara A — kabel USB (adb)
1. Aktifkan **Opsi Pengembang** → **USB Debugging** di HP.
2. Sambungkan HP ke komputer, cek terdeteksi:
   ```bash
   adb devices
   ```
3. Pasang:
   ```bash
   adb install -r build/app/outputs/flutter-apk/app-release.apk
   ```
   Atau langsung jalankan dari source ke HP yang tersambung:
   ```bash
   flutter run --release
   ```

### Cara B — salin file APK
1. Salin `app-release.apk` ke HP (USB / Google Drive / WhatsApp ke diri sendiri).
2. Buka file di HP → izinkan **"Instal dari sumber tidak dikenal"** → Pasang.

Setelah terpasang, ikon **WargaFinance AI** (logo dompet) muncul di launcher.

---

## 6. Login demo

| Email | Password |
|-------|----------|
| `budi@wargafinance.com` | `pass123` |

(Di layar login ada tombol untuk mengisi akun demo otomatis.)

---

## 7. Mengaktifkan Chat AI (opsional)

Chat AI memanggil backend Next.js `POST {BASE_URL}/api/chat`.
Jika backend **tidak** aktif, aplikasi otomatis memakai **parser offline**
(transaksi tetap tercatat, ditandai "offline").

Untuk AI sungguhan:
1. Jalankan backend Next.js dengan `GEMINI_API_KEY` terisi.
2. Di aplikasi → menu **Setting** → isi **BASE_URL**:
   - Emulator Android → `http://10.0.2.2:3000` (default; menunjuk localhost komputer).
   - HP fisik (satu WiFi) → `http://<IP-LAN-komputer>:3000` (mis. `http://192.168.1.10:3000`).
   - Backend ter-deploy → URL https-nya (mis. Cloud Run).

> Aplikasi sudah memiliki izin `INTERNET` dan `usesCleartextTraffic=true`
> (agar backend dev `http://` dapat diakses saat pengembangan).

---

## 8. Membersihkan build (jika perlu)
```bash
flutter clean && flutter pub get
```
