-- GENERATED FILE — DO NOT EDIT BY HAND.
-- Source: frontend/content/education.json via scripts/gen-lesson-seed.mjs.
-- Note: This seed intentionally bypasses the publish_lesson() rule by inserting
-- initial modules directly as 'published' and leaving non-legalisasi sources empty.

-- Module 1: lit-dasar
insert into public.lessons (id, sort_order, segments, status)
values ('lit-dasar', 1, '{}'::text[], 'published');

insert into public.lesson_versions (id, lesson_id, content, sources, checked_at, note, author_id)
values (
  'b7c2c78c-4096-56e4-8e17-b8bf7ee48810'::uuid,
  'lit-dasar',
  $lesson${
  "id": "lit-dasar",
  "title": "Literasi Keuangan Dasar UMKM",
  "badgeName": "Warung Rapi",
  "duration": "5 Menit",
  "description": "Hindari kesalahan nomor 1 di warung: uang rumah dan uang dagangan tercampur. Di sini Anda belajar cara mengambil gaji untuk diri sendiri dari warung dengan cara yang rapi dan aman.",
  "shortDescription": "Cara memisahkan uang rumah tangga dari modal warung supaya uang tidak bocor sedikit-sedikit.",
  "difficulty": "Pemula",
  "targetCapaian": [
    "Bisa menahan modal usaha agar tidak terpakai untuk belanja dapur rumah.",
    "Memakai dompet warung dan dompet pribadi yang terpisah.",
    "Menetapkan batas wajar gaji untuk diri sendiri (prive: uang pribadi yang diambil dari warung)."
  ],
  "learningPath": [
    "Kenapa uang warung dan uang rumah dipisah",
    "Dua dompet, tidak dicampur",
    "Aturan gaji untuk diri sendiri (prive)",
    "Latihan: minyak goreng dari rak jualan"
  ],
  "subMateris": [
    {
      "title": "Dua dompet, tidak dicampur",
      "shortIntro": "Kenapa warung kelontong yang ramai bisa tiba-tiba kehabisan modal kulakan?",
      "body": "Banyak warung kehabisan modal bukan karena sepi pembeli, tapi karena uang dagangan terpakai untuk keperluan pribadi tanpa dicatat. Aturan dasarnya: \n\n1. Tentukan 'gaji' bulanan atau harian untuk diri Anda sendiri. Ambil jumlah yang wajar sesuai untung warung.\n2. Siapkan dompet atau rekening yang terpisah. Jangan pakai uang jualan untuk uang jajan anak atau belanja sayur di rumah.\n3. Catat setiap pengeluaran kecil saat itu juga. Di WargaFinance, Anda tinggal ketik seperti chat, lalu asisten memilahkannya."
    },
    {
      "title": "Gaji untuk diri sendiri (prive)",
      "shortIntro": "Bagaimana cara mengambil uang dari warung tanpa mengambil modal usaha seenaknya?",
      "body": "Kalau Anda sendiri yang melayani pembeli, anggap Anda 'karyawan' di warung sendiri. Uang pribadi yang Anda ambil dari warung disebut prive.\n\n• Misalnya untung bersih warung Anda rata-rata Rp 4.000.000 sebulan.\n• Tetapkan gaji Anda Rp 2.500.000 per bulan (sekitar Rp 80.000 per hari).\n• Sisanya, Rp 1.500.000, disisihkan sebagai tabungan modal.\n• Kalau terpaksa mengambil beras jualan untuk dimasak di rumah, catat sebagai 'Pribadi' sebesar harga modalnya."
    }
  ],
  "youtubeId": "7yW_GD-RoZY",
  "youtubeTitle": "Cara Mengelola & Mengatur Keuangan untuk Pemula (Satu Persen)",
  "practiceScenario": {
    "title": "Praktik Kasus: Minyak Goreng Rumah Tangga",
    "instructions": "Bayangkan Anda pemilik warung sembako. Minyak goreng di dapur rumah habis, lalu Anda mengambil 1 botol dari rak jualan.",
    "question": "Apa cara mencatat yang paling rapi dan aman untuk pembukuan?",
    "options": [
      "Dibiarkan saja karena warung itu milik sendiri, tidak perlu repot mencatat",
      "Dicatat sebagai pengeluaran pribadi (prive), atau bayar tunai ke laci sebesar harga modalnya",
      "Dicatat sebagai biaya bahan baku warung"
    ],
    "correctIndex": 1,
    "explanation": "Tepat! Barang jualan yang dipakai di rumah harus dicatat sebagai 'pribadi' atau dibayar tunai ke laci. Dengan begitu modal warung tidak bocor sedikit-sedikit."
  }
}$lesson$::jsonb,
  '{}'::text[],
  '2026-12-15'::date,
  'Versi awal dari education.json',
  null
);

update public.lessons
set published_version_id = 'b7c2c78c-4096-56e4-8e17-b8bf7ee48810'::uuid
where id = 'lit-dasar';

-- Module 2: harga-jual
insert into public.lessons (id, sort_order, segments, status)
values ('harga-jual', 2, '{}'::text[], 'published');

insert into public.lesson_versions (id, lesson_id, content, sources, checked_at, note, author_id)
values (
  '5a15d687-6618-5941-a296-a78360a4c5f5'::uuid,
  'harga-jual',
  $lesson${
  "id": "harga-jual",
  "title": "Penetapan Harga Jual & HPP",
  "badgeName": "Jago Hitung Harga",
  "duration": "5 Menit",
  "description": "Pelajari cara menghitung HPP (modal per porsi) supaya tidak rugi gara-gara salah tebak harga jual. Pahami juga beda untung dari harga jual dan untung dari harga beli.",
  "shortDescription": "Cara menghitung HPP (modal per porsi) supaya harga jual selalu memberi untung.",
  "difficulty": "Pemula",
  "targetCapaian": [
    "Menghitung semua biaya yang masuk ke HPP (modal per porsi).",
    "Menghitung biaya yang sering terlupa, seperti gas, bumbu, dan plastik pembungkus.",
    "Mengerti beda untung dari harga jual (margin) dengan untung dari harga beli (markup)."
  ],
  "learningPath": [
    "Apa saja yang masuk ke HPP",
    "Biaya yang naik-turun dan biaya tetap tiap bulan",
    "Rumus harga jual dari target untung",
    "Latihan: keripik singkong"
  ],
  "subMateris": [
    {
      "title": "Menghitung HPP (modal per porsi)",
      "shortIntro": "Banyak pedagang lupa menghitung biaya gas, minyak, dan upah pekerja.",
      "body": "HPP (Harga Pokok Penjualan) adalah semua modal yang keluar untuk membuat satu porsi. HPP bukan cuma harga beli bahan utama.\n\nCaranya: jumlahkan semua biaya per porsi:\n• Harga beli bahan (beras, ayam, cabai)\n• Kemasan (plastik, styrofoam, karet)\n• Pendukung (gas elpiji, minyak goreng, garam, listrik)\n• Upah pekerja per porsi, kalau Anda dibantu orang lain\n\nContoh: modal 1 porsi nasi goreng ternyata Rp 7.500 setelah bumbu dan gas ikut dihitung."
    },
    {
      "title": "Untung dari harga jual vs untung dari harga beli",
      "shortIntro": "Margin dihitung dari harga jual, sedangkan markup dihitung dari harga beli.",
      "body": "Rumus untuk menentukan harga jual dari target untung (margin):\n\n• Harga Jual = HPP / (1 - target margin)\n• Misalnya HPP nasi goreng Rp 8.000 dan Anda ingin untung 40% dari harga jual (0,4). Angka ini untung kotor, belum dikurangi sewa, listrik, dan gaji.\n• Harga Jual = Rp 8.000 / (1 - 0,4) = Rp 8.000 / 0,6 = Rp 13.333.\n• Anda bisa membulatkannya menjadi Rp 13.500 atau Rp 14.000.\n• Kalau hanya menambah Rp 3.000 dari harga beli (markup), untung Anda sering tergerus saat harga bahan di pasar naik-turun."
    }
  ],
  "practiceScenario": {
    "title": "Praktik Kasus: Keripik Singkong Renyah",
    "instructions": "HPP (modal) per bungkus keripik Anda Rp 6.000. Anda menjual di toko seharga Rp 10.000.",
    "question": "Berapa persen untung kotor dari harga jual tersebut?",
    "options": [
      "100% dari modal",
      "40% dari harga jual",
      "60% dari harga kulakan"
    ],
    "correctIndex": 1,
    "explanation": "Benar! Untung Anda Rp 4.000 (Rp 10.000 - Rp 6.000). Untung dari harga jual dihitung: untung / harga jual = 4.000 / 10.000 = 40%."
  }
}$lesson$::jsonb,
  '{}'::text[],
  '2026-12-15'::date,
  'Versi awal dari education.json',
  null
);

update public.lessons
set published_version_id = '5a15d687-6618-5941-a296-a78360a4c5f5'::uuid
where id = 'harga-jual';

-- Module 3: legalisasi
insert into public.lessons (id, sort_order, segments, status)
values ('legalisasi', 3, '{}'::text[], 'published');

insert into public.lesson_versions (id, lesson_id, content, sources, checked_at, note, author_id)
values (
  'fc710c92-3a62-56b0-b20e-f36a0ff7d32c'::uuid,
  'legalisasi',
  $lesson${
  "id": "legalisasi",
  "title": "Izin Usaha dan Pinjaman Modal",
  "badgeName": "Paham Izin Usaha",
  "duration": "5 Menit",
  "description": "Cara membuat NIB lewat HP dan gambaran mengurus sertifikat halal lewat program pemerintah. Ada juga pengenalan Kredit Usaha Rakyat (KUR) untuk pinjaman modal.",
  "shortDescription": "Panduan membuat NIB (Nomor Induk Berusaha) lewat HP dan gambaran cara mendapat pinjaman modal.",
  "difficulty": "Menengah",
  "targetCapaian": [
    "Membuat akun OSS di oss.go.id.",
    "Tahu cara mendaftar sertifikat halal lewat program SEHATI, dan syarat yang perlu dicek.",
    "Menyiapkan catatan keuangan yang rapi untuk mengajukan KUR."
  ],
  "learningPath": [
    "Menyiapkan data usaha",
    "Membuat NIB (Nomor Induk Berusaha)",
    "Sertifikat halal lewat self-declare (pernyataan sendiri)",
    "Latihan: mengurus izin tanpa calo"
  ],
  "subMateris": [
    {
      "title": "Nomor Induk Berusaha (NIB)",
      "shortIntro": "Tahukah Anda, membuat NIB lewat HP itu tidak dipungut biaya?",
      "body": "NIB (Nomor Induk Berusaha) didaftarkan lewat sistem OSS di oss.go.id, yang dikelola pemerintah (Kementerian Investasi/BKPM). Pendaftaran NIB tidak dipungut biaya, dan prosesnya biasanya cepat. Cukup siapkan data diri dan data usaha.\n\nManfaat punya NIB:\n1. Usaha Anda tercatat resmi di pemerintah.\n2. Bank biasanya meminta bukti usaha saat mengajukan pinjaman seperti KUR, dan NIB membantu di sini. KUR adalah pinjaman bersubsidi dari pemerintah lewat bank. Per 2026 bunganya sekitar 6% setahun, tapi bisa berubah dan syaratnya berbeda tiap bank, jadi tanyakan ke bank penyalur KUR."
    },
    {
      "title": "Sertifikat halal lewat self-declare",
      "shortIntro": "Pembeli lebih tenang berbelanja di tempat yang produknya bersertifikat halal.",
      "body": "Pemerintah punya program SEHATI (Sertifikasi Halal Gratis) untuk pelaku usaha mikro dan kecil. Kuotanya terbatas tiap tahun, dan syaratnya ketat.\n\nGambaran langkahnya:\n• Siapkan NIB dan pastikan produk Anda termasuk yang boleh memakai self-declare: bahan sudah pasti halal dan proses pembuatannya sederhana.\n• Beli bahan dari produsen yang sudah bersertifikat halal (misalnya tepung bermerek, daging dari rumah potong yang resmi).\n• Daftar lewat ptsp.halal.go.id. Pendamping proses produk halal akan memeriksa proses di dapur Anda.\n\nSebelum mendaftar, cek dulu di bpjph.halal.go.id apakah jenis usaha dan produk Anda memenuhi syarat tahun ini. Biaya pendaftaran program SEHATI tidak dipungut. Kalau ada yang meminta bayaran atas nama program ini, tanyakan dulu ke BPJPH."
    }
  ],
  "practiceScenario": {
    "title": "Praktik Kasus: Mengurus Izin Tanpa Calo",
    "instructions": "Seorang calo menawarkan pembuatan NIB kilat seharga Rp 500.000 dan berjanji langsung disetujui.",
    "question": "Apa respons terbaik Anda?",
    "options": [
      "Membayar Rp 500.000 demi praktis karena mendaftar sendiri disangka rumit",
      "Menolak dengan sopan, lalu membuka situs resmi oss.go.id di HP untuk mendaftar NIB sendiri tanpa biaya",
      "Tidak mengurus izin sama sekali karena warung kecil tidak perlu izin"
    ],
    "correctIndex": 1,
    "explanation": "Tepat! Pendaftaran NIB lewat portal OSS pemerintah tidak dipungut biaya, jadi tidak perlu membayar calo. Uang itu lebih baik jadi modal warung."
  }
}$lesson$::jsonb,
  array[
    'https://oss.go.id',
    'https://jabarprov.go.id/en/berita/pemerintah-permudah-warga-urus-nib-gratis-lewat-oss-23868',
    'https://bpjph.halal.go.id/detail/ini-kriteria-pelaku-umk-yang-dapat-mengajukan-sertifikat-halal-gratis-program-sehati-2026',
    'https://kumparan.com/kumparanfood/warteg-hingga-warsun-bisa-dapat-sertifikasi-halal-gratis-asal-penuhi-syarat-ini-25h0RFgQoHP',
    'https://www.ekon.go.id/publikasi/detail/6784/konsolidasi-kredit-program-pemerintah-2026-perkuat-pedoman-pelaksanaan-kredit-program-optimalkan-penyaluran-dan-wujudkan-pertumbuhan-ekonomi-inklusif-berbasis-usaha-mikro-dan-kecil',
    'https://ekonomi.bisnis.com/read/20251117/9/1929501/pemerintah-tetapkan-skema-baru-kur-bunga-fix-6'
  ]::text[],
  '2026-12-15'::date,
  'Versi awal dari education.json',
  null
);

update public.lessons
set published_version_id = 'fc710c92-3a62-56b0-b20e-f36a0ff7d32c'::uuid
where id = 'legalisasi';

-- Module 4: cash-flow
insert into public.lessons (id, sort_order, segments, status)
values ('cash-flow', 4, '{}'::text[], 'published');

insert into public.lesson_versions (id, lesson_id, content, sources, checked_at, note, author_id)
values (
  'ce028471-2335-5939-9b31-3d0206ada650'::uuid,
  'cash-flow',
  $lesson${
  "id": "cash-flow",
  "title": "Mengatur Uang Masuk dan Keluar",
  "badgeName": "Kas Aman",
  "duration": "4 Menit",
  "description": "Atur uang di laci supaya tidak mendadak kosong saat harus kulakan. Pelajari cara membatasi bon pelanggan supaya uang tunai tetap ada.",
  "shortDescription": "Cara menjaga uang tunai di laci supaya tidak kosong saat belanja kulakan.",
  "difficulty": "Menengah",
  "targetCapaian": [
    "Menjaga uang tunai di laci cukup untuk kulakan tiap hari.",
    "Menawarkan potongan harga kecil untuk pembayaran tunai atau QRIS.",
    "Mengatur bon pelanggan dan mengurangi bon yang tidak dibayar-bayar."
  ],
  "learningPath": [
    "Kenapa uang tunai paling penting",
    "Mengurangi bon sembako yang macet",
    "Menerima pembayaran QRIS",
    "Latihan: menjaga uang di laci"
  ],
  "subMateris": [
    {
      "title": "Cukup uang tunai untuk kulakan",
      "shortIntro": "Barang menumpuk di rak tapi laci kosong melompong?",
      "body": "Ada pepatah: \"uang tunai paling penting\". Di atas kertas warung Anda bisa untung besar. Tapi kalau uangnya tertahan di stok barang yang belum laku dan di bon pelanggan, Anda bisa tidak sanggup bayar tagihan.\n\nCara amannya:\n• Kurangi bon pelanggan lama sedikit demi sedikit.\n• Sediakan pembayaran QRIS supaya uang langsung masuk ke rekening dan lebih kecil kemungkinan terselip atau salah kembalian."
    }
  ],
  "practiceScenario": {
    "title": "Praktik Kasus: Pelanggan Senang Bon",
    "instructions": "Pembeli langganan ingin membawa sembako Rp 150.000 dengan bon, bayar bulan depan. Padahal uang di laci menipis untuk kulakan besok pagi.",
    "question": "Bagaimana cara menyikapi bon ini?",
    "options": [
      "Memberi bon supaya pelanggan tidak kecewa dan pindah warung",
      "Menolak dengan ramah karena uang laci untuk kulakan besok, atau batasi bon sampai jumlah kecil (misalnya Rp 30.000)",
      "Menutup warung lebih awal supaya tidak bertemu pelanggan yang mau ngebon"
    ],
    "correctIndex": 1,
    "explanation": "Betul! Uang laci harus dijaga. Menolak atau membatasi bon adalah cara utama menjaga uang tunai warung agar tidak kehabisan modal."
  }
}$lesson$::jsonb,
  '{}'::text[],
  '2026-12-15'::date,
  'Versi awal dari education.json',
  null
);

update public.lessons
set published_version_id = 'ce028471-2335-5939-9b31-3d0206ada650'::uuid
where id = 'cash-flow';

-- Module 5: scale-up
insert into public.lessons (id, sort_order, segments, status)
values ('scale-up', 5, '{}'::text[], 'published');

insert into public.lesson_versions (id, lesson_id, content, sources, checked_at, note, author_id)
values (
  'c10a25b0-ab5e-5f03-a596-ffd2a42aae2e'::uuid,
  'scale-up',
  $lesson${
  "id": "scale-up",
  "title": "Buka Cabang Baru",
  "badgeName": "Siap Buka Cabang",
  "duration": "4 Menit",
  "description": "Persiapan sebelum membuka warung kedua. Tulis resep dan langkah masak dengan rapi supaya rasanya tetap sama di mana pun.",
  "shortDescription": "Yang perlu disiapkan sebelum membuka warung kedua: resep tertulis, catatan keuangan, dan patungan modal.",
  "difficulty": "Lanjutan",
  "targetCapaian": [
    "Menulis resep dan langkah masak dengan rapi.",
    "Menjaga rasa dan layanan tetap sama saat membuka warung baru.",
    "Mengenal patungan modal dengan mitra secara sederhana dan gotong royong."
  ],
  "learningPath": [
    "Menyamakan resep dan alur kerja",
    "Menilai untung rugi warung pertama",
    "Patungan modal dan membagi tugas",
    "Latihan: membuka warung kedua"
  ],
  "subMateris": [
    {
      "title": "Patungan modal dan warung kedua",
      "shortIntro": "Bagaimana mempersiapkan warung kedua agar rasanya tetap sama?",
      "body": "Jangan buka warung baru sebelum warung pertama bisa berjalan tanpa Anda awasi terus.\n\nYang perlu disiapkan:\n1. Samakan resep dan alur kerja. Rasa masakan dan layanan harus sama di setiap warung. Tulis resep dan langkah masak dengan jelas.\n2. Catatan keuangan yang terpisah untuk tiap warung. Dengan begitu Anda bisa melihat warung mana yang untung dan mana yang rugi.\n3. Kalau butuh mitra, patungan modal bisa jadi pilihan. Sepakati dulu pembagian untung dan tugas, sebaiknya secara tertulis."
    }
  ],
  "practiceScenario": {
    "title": "Praktik Kasus: Membuka Warung Kedua",
    "instructions": "Warung bakso Anda sangat ramai dan Anda berencana membuka warung di kecamatan sebelah.",
    "question": "Apa yang perlu disiapkan lebih dulu?",
    "options": [
      "Menuliskan resep bumbu dan kuah dengan jelas supaya rasanya sama di warung baru",
      "Langsung menyewa ruko mahal dan menyerahkan racikan bumbu secara lisan kepada karyawan baru",
      "Meminjam uang ke rentenir berbunga besar demi cepat buka tanpa perencanaan"
    ],
    "correctIndex": 0,
    "explanation": "Tepat! Resep yang tertulis menjaga rasa tetap sama, dan rasa itulah yang membuat pelanggan kembali, di warung mana pun."
  }
}$lesson$::jsonb,
  '{}'::text[],
  '2026-12-15'::date,
  'Versi awal dari education.json',
  null
);

update public.lessons
set published_version_id = 'c10a25b0-ab5e-5f03-a596-ffd2a42aae2e'::uuid
where id = 'scale-up';
