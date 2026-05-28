"use client";

import React, { useState, useEffect } from "react";
import { 
  BookOpen, 
  Lightbulb, 
  DollarSign, 
  TrendingUp, 
  ExternalLink, 
  CheckCircle2, 
  AlertCircle, 
  Play, 
  Award,
  BookMarked,
  Layers,
  HelpCircle,
  Sparkles,
  ChevronRight,
  ShieldCheck,
  Flame,
  UserCheck,
  Check,
  TrendingDown,
  Info,
  ArrowLeft,
  GraduationCap,
  Clock,
  Target,
  Bookmark,
  Compass,
  CheckCircle,
  Search,
  Filter,
  Menu,
  X
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useChatStore } from "../chat/chatStore";

interface SubMateri {
  title: string;
  shortIntro: string;
  body: string;
}

interface Module {
  id: string;
  title: string;
  badgeName: string;
  badgeIcon: string;
  duration: string;
  description: string;
  shortDescription: string;
  difficulty: "Pemula" | "Menengah" | "Lanjutan";
  colorClass: string;
  thumbnailGradient: string;
  subMateris: SubMateri[];
  targetCapaian: string[];
  learningPath: string[];
  youtubeId?: string;
  youtubeTitle?: string;
  practiceScenario: {
    title: string;
    instructions: string;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

const EDUCATION_MODULES: Module[] = [
  {
    id: "lit-dasar",
    title: "Literasi Keuangan Dasar UMKM",
    badgeName: "Pahlawan Finansial 🎖️",
    badgeIcon: "🎖️",
    duration: "10 Menit",
    description: "Kuasai seni mematikan kesalahan #1 warung: mencampur kas rumah tangga dan modal usaha. Melalui materi ini, Anda akan dibimbing cara mengambil gaji diri sendiri dari warung secara sehat akuntansi.",
    shortDescription: "Cara memisahkan keuangan rumah tangga dan modal usaha warung agar tidak bocor halus.",
    difficulty: "Pemula",
    colorClass: "from-teal-600 to-emerald-500",
    thumbnailGradient: "from-teal-500/20 via-emerald-500/10 to-transparent border-emerald-500/25",
    targetCapaian: [
      "Mampu melarang kebocoran modal untuk kebutuhan dapur pribadi keluarga.",
      "Menerapkan regulasi dompet akun kasir secara terpisah.",
      "Menetapkan batas realistis untuk penggajian pemilik usaha (Prive)."
    ],
    learningPath: [
      "Pengenalan Pemisahan Modul Kas",
      "Prinsip Dompet Terpisah Mutlak",
      "Aturan Gaji Pemilik Usaha (Prive)",
      "Latihan Studi Kasus Sapi Perah (Kuis)"
    ],
    subMateris: [
      {
        title: "Pemisahan Mutlak Uang Kas",
        shortIntro: "Mengapa warung kelontong yang ramai bisa tiba-tiba kehabisan modal kulakan?",
        body: "Banyak pemilik usaha bangkrut bukan karena dagangannya sepi, tapi karena kas usaha terpakai untuk konsumsi pribadi tanpa pembukuan. Aturan dasarnya: \n\n1. Atur 'Gaji Tetap' bulanan atau harian untuk diri Anda sendiri. Ambil nominal wajar sesuai keuntungan warung.\n2. Miliki dompet fisik atau rekening terpisah secara mutlak. Jangan pernah gunakan dompet jualan untuk membayar uang jajan anak atau belanja sayur rumah tangga.\n3. Catat seketika setiap transaksi kecil! Di WargaFinance, Anda tinggal ketik chat dan biarkan asisten AI memilahnya."
      },
      {
        title: "Peraturan 'Gaji Diri Sendiri' (Prive)",
        shortIntro: "Bagaimana cara menarik uang secara aman tanpa menjarah modal usaha?",
        body: "Jika Anda melayani pembeli, Anda adalah 'karyawan' di bisnis Anda sendiri.\n\n• Misalkan keuntungan bersih bulanan warung Anda rata-rata Rp 4.000.000.\n• Tetapkan gaji Anda sebesar Rp 2.500.000 per bulan (atau Rp 80.000 per hari).\n• Biarkan sisa Rp 1.500.000 mengendap sebagai modal cadangan ekspansi.\n• Apabila terpaksa mengambil beras jualan untuk dimasak di rumah, WAJIB dicatatkan sebagai transaksi 'Pribadi' alias penarikan pribadi senilai harga modal."
      }
    ],
    youtubeId: "7yW_GD-RoZY?si=0uqUR_W_cYPmOqaM",
    youtubeTitle: "Cara Mengelola & Pisahkan Keuangan Pribadi dan Bisnis",
    practiceScenario: {
      title: "Praktik Kasus: Minyak Goreng Rumah Tangga",
      instructions: "Bayangkan Anda pemilik warung sembako. Dapur rumah Anda kehabisan minyak goreng, lalu Anda mengambil 1 botol minyak goreng dari laci rak jualan Anda.",
      question: "Apa tindakan pembukuan yang paling sehat secara hukum ekonomi dasar?",
      options: [
        "Membiarkannya saja karena toh warung itu milik Anda sendiri tanpa perlu repot mencatat",
        "Mencatat pengeluaran barang sebagai transaksi pribadi (prive) atau membayar langsung uang tunai senilai harga modal ke laci kas",
        "Membukukannya langsung sebagai pengeluaran biaya bahan baku toko"
      ],
      correctIndex: 1,
      explanation: "Tepat sekali! Mengambil barang jualan untuk konsumsi pribadi wajib dibukukan sebagai 'pribadi' atau dibayar tunai. Dengan begini, modal usaha Anda tidak bocor halus."
    }
  },
  {
    id: "harga-jual",
    title: "Penetapan Harga Jual & HPP",
    badgeName: "Ahli HPP 🎯",
    badgeIcon: "🎯",
    duration: "15 Menit",
    description: "Pelajari rumus menghitung HPP agar tidak lagi merugi gara-gara salah tebak harga jualan. Pahami perbedaan mendasar antara Margin dan Markup agar persentase keuntungan warung tetap terjaga.",
    shortDescription: "Pahami cara menghitung Harga Pokok Penjualan agar penentuan harga jualan selalu memberikan untung.",
    difficulty: "Pemula",
    colorClass: "from-indigo-600 to-blue-500",
    thumbnailGradient: "from-indigo-500/20 via-blue-500/10 to-transparent border-indigo-500/25",
    targetCapaian: [
      "Menentukan komponen HPP (Harga Pokok Penjualan) secara holistik.",
      "Mengalkulasi biaya tersembunyi seperti gas, bumbu, plastik pembungkus.",
      "Mengerti perbedaan margin keuntungan versus markup harga modal."
    ],
    learningPath: [
      "Memahami Komponen Dasar HPP",
      "Kalkulasi Biaya Variabel & Tetap",
      "Rumus Margin keuntungan yang Ideal",
      "Kuis Menghitung Keripik Singkong"
    ],
    subMateris: [
      {
        title: "Menghitung HPP (Harga Pokok Penjualan)",
        shortIntro: "Banyak pedagang lupa menghitung biaya gas, minyak, dan upah tenaga kerja.",
        body: "HPP bukan sekadar harga beli bahan utama baku jualan.\n\nHuruf rahasianya adalah menjumlahkan seluruh biaya variabel real:\n• Harga beli bahan baku (beras, ayam, cabai)\n• Kemasan (plastik, styrofoam, karet)\n• Konsumsi penunjang (tabung gas elpiji, minyak goreng, garam, listrik)\n• Upah pekerja per porsi jika Anda dibantu asisten.\n\nContoh: Total pembuatan 1 porsi Nasi Goreng adalah Rp 7.500 setelah segala bumbu dan gas dihitung teliti."
      },
      {
        title: "Margin vs Markup Keuntungan",
        shortIntro: "Margin dihitung dari persentase harga jual, sedangkan markup dihitung dari harga beli.",
        body: "Rumus Margin Keuntungan kotor yang dianjurkan perbankan:\n\n• Harga Jual = HPP / (1 - Target Margin)\n• Jika HPP nasi goreng Rp 8.050 dan Anda mengincar Margin keuntungan bersih sebesar 40% (0.4):\n• Harga Jual = Rp 8.000 / (1 - 0.4) = Rp 8.000 / 0.6 = Rp 13.333.\n• Anda bisa membulatkannya menjadi Rp 13.500 atau Rp 14.000.\n• Jika Anda sekadar menambahkan Rp 3.000 langsung (Markup), potensi untung Anda sering tergerus fluktuasi harga komoditas pasar."
      }
    ],
    youtubeId: "H-DeO-hnyTc?si=wl3efQjM40-QFQxv",
    youtubeTitle: "Cara Menghitung HPP & Menentukan Harga Jual Produk UMKM",
    practiceScenario: {
      title: "Praktik Kasus: Keripik Singkong Renyah",
      instructions: "HPP per bungkus keripik Anda adalah Rp 6.000. Anda menetapkan harga jual di toko sebesar Rp 10.000.",
      question: "Berapa persentase Margin Keuntungan kotor dari harga jual tersebut?",
      options: [
        "100% dari modal dasar",
        "40% dari harga jual produk",
        "60% dari harga kulakan awal"
      ],
      correctIndex: 1,
      explanation: "Benar! Profit Anda adalah Rp 4.000 (Rp 10.000 - Rp 6.000). Margin dihitung dari: Profit / Harga Jual = 4.000 / 10.000 = 40%."
    }
  },
  {
    id: "legalisasi",
    title: "Legalisasi Usaha & Akses Kredit",
    badgeName: "UMKM Halal 📜",
    badgeIcon: "📜",
    duration: "12 Menit",
    description: "Cara praktis membuat NIB gratis dan mengurus sertifikasi halal untuk melipatgandakan kepercayaan konsumen. Temukan juga taktik jitu mengajukan Kredit Usaha Rakyat (KUR) bank berbunga bersubsidi.",
    shortDescription: "Panduan menerbitkan NIB (Nomor Induk Berusaha) gratis lewat HP dan cara mendapat modal perbankan.",
    difficulty: "Menengah",
    colorClass: "from-amber-600 to-yellow-500",
    thumbnailGradient: "from-amber-500/20 via-yellow-500/10 to-transparent border-amber-500/25",
    targetCapaian: [
      "Membuat akun OSS secara terdaftar di Kementerian Koperasi dan UMKM.",
      "Mengurus Surat Sertifikasi Halal gratis lewat skema program SEHATI.",
      "Mempersiapkan rincian berkas finansial sehat untuk pinjaman KUR bank mikro."
    ],
    learningPath: [
      "Persiapan Data Legalitas Usaha",
      "Penerbitan Nomor Induk Berusaha (NIB)",
      "Sertifikasi Halal Mandiri (Self-Declare)",
      "Kuis Mengurus Legalitas Mandiri"
    ],
    subMateris: [
      {
        title: "Nomor Induk Berusaha (NIB) Instan",
        shortIntro: "Tahukah Anda bahwa membuat izin usaha resmi itu gratis dan bisa dilakukan via handphone?",
        body: "Sejak era OSS (Online Single Submission), setiap pemilik warung bisa mendaftarkan NIB (Nomor Induk Berusaha) hanya dalam 15 menit melalui situs oss.go.id.\n\nKeuntungan memiliki NIB:\n1. Diakui sebagai usaha legal terdaftar di Kementerian Koperasi & UMKM.\n2. Syarat utama mengajukan pinjaman Kredit Usaha Rakyat (KUR) bank dengan bunga bersubsidi hanya 6% setahun.\n3. Membuka peluang terpilih menerima bantuan alat perkakas gratis dari dinas provinsi lokal."
      },
      {
        title: "Sertifikat Halal Mandiri Gratis (Self-Declare)",
        shortIntro: "Konsumen modern lebih merasa tenang berbelanja di warung berlabel halal resmi.",
        body: "Pemerintah menyediakan program SEHATI (Sertifikasi Halal Gratis) untuk pelaku UMKM kuliner skala mikro.\n\nLangkahnya mudah:\n• Pastikan bahan utama Anda beli dari produsen yang sudah bersertifikat halal (misalnya tepung terigu bermerek, daging segar berlogo halal dari RPU resmi).\n• Daftar online melalui portal sehati.halal.go.id.\n• Pendamping halal setempat akan datang memverifikasi proses higienis dapur Anda tanpa memungut bayaran sepeser pun."
      }
    ],
    youtubeId: "O9h7y_oW_T8",
    youtubeTitle: "Tips Sukses & Cara Urus Legalitas UMKM Paling Mudah",
    practiceScenario: {
      title: "Praktik Kasus: Mengurus Legalitas Tanpa Calo",
      instructions: "Seorang calo datang menawarkan pembuatan NIB kilat seharga Rp 500.000 kepada Anda dengan janji manis persetujuan instan.",
      question: "Apa respon terbaik Anda menyikapi tawaran ini?",
      options: [
        "Membayar Rp 500.000 demi kepraktisan karena mendaftar sendiri disangka sangat berbelit-belit",
        "Menolak dengan sopan, lalu membuka situs resmi oss.go.id di HP untuk mendaftar izin NIB secara mandiri & gratis tanpa biaya",
        "Mengabaikan izin legalitas selamanya karena warung kecil tidak membutuhkan izin hukum"
      ],
      correctIndex: 1,
      explanation: "Luar biasa cerdas! Pembuatan NIB di portal OSS pemerintah dijamin 100% gratis tanpa pungutan apapun. Hindari calo demi menghemat modal berharga warung Anda."
    }
  },
  {
    id: "cash-flow",
    title: "Manajemen Arus Kas (Cash Flow)",
    badgeName: "Raja Cashflow 💸",
    badgeIcon: "💸",
    duration: "10  Menit",
    description: "Ketahui cara memutar kas kasir agar tidak terjebak dalam krisis uang tunai mendadak. Atur batas aman utang pelanggan / kas bon jualan agar likuiditas usaha tidak terganggu.",
    shortDescription: "Trik mengendalikan peredaran uang kas fisik agar kasir toko tidak pernah kosong pas belanja logistik.",
    difficulty: "Menengah",
    colorClass: "from-purple-600 to-pink-500",
    thumbnailGradient: "from-purple-500/20 via-pink-500/10 to-transparent border-purple-500/25",
    targetCapaian: [
      "Mengontrol keseimbangan perputaran kas riil di toko harian.",
      "Menerapkan diskon/insentif pembayaran tunai atau digital QRIS.",
      "Mengontrol piutang dan menekan risiko kas bon mandek pembeli."
    ],
    learningPath: [
      "Konsep Uang Tunai adalah Raja",
      "Mengurangi Kebocoran Kas Bon Sembako",
      "Penerimaan Pembayaran Non-Tunai QRIS",
      "Kuis Menyelamatkan Likuiditas Toko"
    ],
    subMateris: [
      {
        title: "Aturan Likuiditas Kas Toko",
        shortIntro: "Aset menumpuk di inventori gudang tapi laci kasir kosong melompong?",
        body: "Ada istilah legendaris: 'Cash is King' (Uang tunai adalah raja). Usaha Anda boleh jadi membukukan untung besar di atas kertas, tapi jika seluruh uang tertimbun dalam bentuk piutang utang pelanggan atau tumpukan barang dagangan yang belum laku, Anda terancam gagal bayar tagihan.\n\nTaktik amannya:\n• Kurangi porsi toleransi utang pelanggan lama secara bertahap.\n• Sediakan opsi pembayaran digital (QRIS) agar uang langsung ditransfer masuk rekening tabungan seketika tanpa risiko dicuri asisten."
      }
    ],
    youtubeId: "p-3S1B5qU9g",
    youtubeTitle: "Mengatur Cash Flow Keuangan UMKM Agar Putaran Kas Selalu Sehat",
    practiceScenario: {
      title: "Praktik Kasus: Pelanggan Senang Utang",
      instructions: "Seorang pembeli langganan ingin membawa sembako senilai Rp 150.000 dengan sistem bon bayar bulan depan, padahal laci kasir Anda sedang menipis untuk modal kulakan besok pagi.",
      question: "Bagaimana cara menyikapi bon ini?",
      options: [
        "Memberikan bon demi menjaga perasaan agar pelanggan tidak kecewa dan kabur",
        "Menolak secara ramah dengan alasan kas sedang dialokasikan penuh untuk kulakan esok subuh, atau batasi bon maksimal Rp 30.000 saja",
        "Menutup warung lebih cepat agar terhindar dari pelanggan yang berniat utang"
      ],
      correctIndex: 1,
      explanation: "Hebat! Manajemen kas harus tegas. Melarang atau membatasi nominal bon adalah cara utama menyelamatkan likuiditas usaha mikro dari risiko kebangkrutan tersembunyi."
    }
  },
  {
    id: "scale-up",
    title: "Scale Up & Strategi Ekspansi Bisnis",
    badgeName: "Raksasa Scale-up 🚀",
    badgeIcon: "🚀",
    duration: "18 Menit",
    description: "Tingkatkan kelas warung Anda menjadi jaringan warung digital mumpuni dan menjalin kemitraan investasi. Buat Standar Operasional Prosedur (SOP) rasa jualan porsi agar rasa tetap otentik.",
    shortDescription: "Taktik menduplikasi cabang usaha, mempekerjakan karyawan, dan mengontrol kas multi-warung.",
    difficulty: "Lanjutan",
    colorClass: "from-rose-600 to-red-500",
    thumbnailGradient: "from-rose-500/20 via-red-500/10 to-transparent border-rose-500/25",
    targetCapaian: [
      "Membuat draft SOP pembuatan menu rasa makanan secara tertata basah.",
      "Menggandakan cabang baru tanpa kehilangan kontrol pengawasan mutu kasir.",
      "Menerapkan konsep kemitraan modal/waralaba lokal sederhana secara gotong royong."
    ],
    learningPath: [
      "Persiapan Standarisasi Bisnis SOP",
      "Evaluasi Kinerja Keuangan Cabang-1",
      "Kemitraan Modal & Sistem Delegasi Tugas",
      "Kuis Ujian Kelayakan Cabang Baru"
    ],
    subMateris: [
      {
        title: "Sistem Waralaba dan Kemitraan Lokal",
        shortIntro: "Bagaimana cara menduplikasi warung dari 1 cabang menjadi 3 cabang secara terstruktur?",
        body: "Jangan membuka cabang baru sebelum sistem operasional cabang pertama Anda berjalan mandiri.\n\nAspek wajib scale-up:\n1. Standarisasi Resep & Alur: Rasa masakan atau kualitas layanan harus sama persis di setiap cabang. Tulis SOP (Standard operating procedure) tertulis.\n2. Kontrol Keuangan Terpusat: Gunakan asisten pencatatan WargaFinance AI agar transaksi harian multi-asisten di cabang baru bisa Anda pantau secara real-time dari jauh tanpa kecurangan."
      }
    ],
    youtubeId: "p-3S1B5qU9g",
    youtubeTitle: "Strategi Scale-Up Bisnis UMKM Naik Kelas Lewat Digitalisasi",
    practiceScenario: {
      title: "Praktik Kasus: Pembukaan Cabang Kedua",
      instructions: "Warung bakso Anda sangat ramai dan Anda berencana membuka cabang di kecamatan sebelah.",
      question: "Langkah mendasar apa yang wajib disiapkan terlebih dahulu?",
      options: [
        "Mendokumentasikan resep bumbu kaldu rahasia secara tertulis (SOP) agar rasa tetap serasi di cabang baru",
        "Langsung menyewa ruko mahal dan menyerahkan sepenuhnya racikan bumbu lisan kepada karyawan baru",
        "Meminjam uang rentenir berbunga besar demi ekspansi instan tanpa perencanaan matang"
      ],
      correctIndex: 0,
      explanation: "Tepat sekali! Membakukan resep secara tertulis (SOP) memastikan konsistensi rasa yang menjadi alasan pelanggan menyukai bisnis Anda di mana pun cabangnya didirikan."
    }
  }
];

export default function EducationList() {
  const { transactions } = useChatStore();

  // "catalog" | "detail" | "active-learning"
  const [viewState, setViewState] = useState<"catalog" | "detail" | "active-learning">("catalog");
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(true);
  const [selectedModuleId, setSelectedModuleId] = useState<string>("lit-dasar");
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [selectedYt, setSelectedYt] = useState<string | null>(null);
  
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDiff, setSelectedDiff] = useState<"Semua" | "Pemula" | "Menengah" | "Lanjutan">("Semua");

  // Gamification & Progress Persistence (Client Side)
  const [completedQuizzes, setCompletedQuizzes] = useState<Record<string, boolean>>(() => {
    if (typeof window !== "undefined") {
      const savedQuizzes = localStorage.getItem("wargafinance_quizzes_completed");
      return savedQuizzes ? JSON.parse(savedQuizzes) : {};
    }
    return {};
  });

  const [streakDays, setStreakDays] = useState<number>(() => {
    if (typeof window !== "undefined") {
      const savedStreak = localStorage.getItem("wargafinance_streak_val");
      return savedStreak ? Number(savedStreak) : 3;
    }
    return 3;
  });

  const [selectedAns, setSelectedAns] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);

  // Sync state harian
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedStreak = localStorage.getItem("wargafinance_streak_val");
      if (!savedStreak) {
        localStorage.setItem("wargafinance_streak_val", "3");
      }
    }
  }, []);

  // Compute stats
  const totalPemasukanVal = transactions.filter(tx => tx.tipe === "pemasukan").reduce((sum, tx) => sum + tx.nominal, 0);
  const totalPengeluaranVal = transactions.filter(tx => tx.tipe === "pengeluaran").reduce((sum, tx) => sum + tx.nominal, 0);

  // Dynamic AI Recommendation Engine based on transaction patterns
  const getAIRecommendation = () => {
    if (transactions.length === 0) {
      return {
        moduleSuggestId: "lit-dasar",
        reason: "Belum mendeteksi pembukuan aktif. Modul Literasi Keuangan Dasar direkomendasikan untuk menata pondasi toko perdana!"
      };
    }

    const ratio = totalPengeluaranVal / (totalPemasukanVal || 1);
    
    if (ratio > 0.8) {
      return {
        moduleSuggestId: "cash-flow",
        reason: "Deteksi Pengeluaran Sangat Tinggi! Kas Anda terancam menipis. Sangat mendesak mempelajari 'Manajemen Arus Kas' untuk mengendalikan kebocoran uang toko."
      };
    }

    const bahanBakuSum = transactions.filter(tx => tx.kategori === "bahan_baku" || tx.kategori === "belanja_bahan").reduce((s, tx) => s + tx.nominal, 0);
    if (bahanBakuSum > totalPemasukanVal * 0.4) {
      return {
        moduleSuggestId: "harga-jual",
        reason: "Biaya Bahan Baku dominan! Sangat disarankan mempelajari 'Penetapan Harga Jual & HPP' agar persentase keuntungan penjualan Anda tidak merugi."
      };
    }

    if (transactions.length > 5 && totalPemasukanVal > 1000000) {
      return {
        moduleSuggestId: "scale-up",
        reason: "Performa Warung Stabil & Mantap! Anda siap melangkah lebih maju. Pelajari modul 'Scale Up & Strategi Ekspansi' untuk memperluas jangkauan!"
      };
    }

    return {
      moduleSuggestId: "legalisasi",
      reason: "Catatan keuangan tercatat rapi. Kembangkan bisnis Anda ke status resmi dengan modul 'Legalisasi Usaha & KUR' untuk meyakinkan perbankan!"
    };
  };

  const aiRec = getAIRecommendation();
  const currentModule = EDUCATION_MODULES.find(m => m.id === selectedModuleId) || EDUCATION_MODULES[0];

  const handleSelectModule = (id: string, state: "detail" | "active-learning" = "detail") => {
    setSelectedModuleId(id);
    setViewState(state);
    setActiveStepIdx(0);
    setSelectedAns(null);
    setQuizSubmitted(false);
    setSelectedYt(null);
  };

  const handleNextStep = () => {
    if (activeStepIdx < currentModule.subMateris.length) {
      setActiveStepIdx(prev => prev + 1);
    }
  };

  const handlePrevStep = () => {
    if (activeStepIdx > 0) {
      setActiveStepIdx(prev => prev - 1);
    }
  };

  const handleOptionClick = (idx: number) => {
    if (quizSubmitted) return;
    setSelectedAns(idx);
  };

  const handleSubmitQuiz = () => {
    if (selectedAns === null) return;
    setQuizSubmitted(true);

    if (selectedAns === currentModule.practiceScenario.correctIndex) {
      const nextCompleted = { ...completedQuizzes, [currentModule.id]: true };
      setCompletedQuizzes(nextCompleted);
      if (typeof window !== "undefined") {
        localStorage.setItem("wargafinance_quizzes_completed", JSON.stringify(nextCompleted));
        const nextStreak = streakDays + 1;
        setStreakDays(nextStreak);
        localStorage.setItem("wargafinance_streak_val", String(nextStreak));
      }
    }
  };

  const finishedCount = Object.keys(completedQuizzes).length;
  const progressPercent = Math.round((finishedCount / EDUCATION_MODULES.length) * 100);

  // Filtered modules
  const filteredModules = EDUCATION_MODULES.filter(m => {
    const matchesSearch = m.title.toLowerCase().includes(searchQuery.toLowerCase()) || m.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesDiff = selectedDiff === "Semua" || m.difficulty === selectedDiff;
    return matchesSearch && matchesDiff;
  });

  return (
    <div id="education-root" className="flex flex-col h-full bg-slate-900 text-slate-100 overflow-hidden">
      
      {/* Platform Banner Header */}
      {viewState !== "active-learning" && (
        <div className="p-4 sm:p-5 bg-linear-to-r from-indigo-950 via-slate-950 to-emerald-950 border-b border-slate-800 space-y-4 shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="p-2.5 bg-indigo-505/10 rounded-2xl border border-indigo-500/20 text-indigo-400">
                <GraduationCap className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-extrabold tracking-tight text-white flex items-center gap-2">
                  Edukasi Bisnis Warga
                  <span className="bg-emerald-500/10 border border-emerald-500/35 text-emerald-405 text-[9px] px-2 py-0.5 rounded-full font-mono font-bold uppercase tracking-wider">
                    Kurikulum UMKM Indonesia
                  </span>
                </h1>
                <p className="text-xs text-slate-450 mt-0.5 max-w-lg">
                  Kurikulum finansial siap terap. Pelajari modul pembelajaran secara mandiri, lulus kuis, dan kumpulkan lencana penghargaan usaha Anda.
                </p>
              </div>
            </div>

            {/* Gamification Panel */}
            <div className="flex items-center space-x-4 bg-slate-950/50 border border-slate-800/80 px-4 py-2.5 rounded-2xl self-start sm:self-auto">
              <div className="flex items-center space-x-2 text-yellow-500">
                <Flame className="h-5 w-5 fill-yellow-600 animate-bounce" />
                <div className="text-left">
                  <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-black leading-none">Streak Belajar</span>
                  <span className="text-xs font-black text-white">{streakDays} Hari Rutin</span>
                </div>
              </div>
              <div className="w-[1px] h-6 bg-slate-800"></div>
              <div className="text-left">
                <span className="text-[9px] text-slate-500 uppercase tracking-widest block font-black leading-none">PROGRES BELAJAR</span>
                <span className="text-xs font-extrabold text-emerald-405 font-mono">{progressPercent}% ({finishedCount} / {EDUCATION_MODULES.length} Lulus)</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Render */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          
          {/* STATE 1: CATALOG VIEW (Dicoding / Coursera Style Grid) */}
          {viewState === "catalog" && (
            <motion.div
              key="catalog"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="p-4 sm:p-6 space-y-6 max-w-7xl mx-auto"
            >
              {/* AI RECOMMENDATION BOX ON TOP (GIVES HIGH COMPOSURE) */}
              <div className="bg-linear-to-r from-indigo-950/40 via-slate-950 to-slate-900 border border-indigo-500/20 p-4 rounded-3xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl">
                <div className="flex items-center space-x-3">
                  <div className="p-2.5 bg-indigo-500/10 rounded-xl">
                    <Sparkles className="h-5 w-5 text-indigo-400 animate-pulse" />
                  </div>
                  <div>
                    <h5 className="text-xs font-bold text-indigo-400">Rekomendasi Jalur Belajar Personal</h5>
                    <p className="text-xs text-slate-300 leading-relaxed font-sans mt-0.5">
                      &quot;{aiRec.reason}&quot;
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => handleSelectModule(aiRec.moduleSuggestId, "detail")}
                  className="bg-indigo-605 col-span-2 text-white hover:bg-indigo-500 active:scale-[0.98] transition-all text-xs font-bold px-4 py-2 rounded-xl border border-indigo-400/20 cursor-pointer self-end md:self-auto shrink-0"
                >
                  Pelajari Sekarang ➔
                </button>
              </div>

              {/* SEARCH & SYSTEM FILTER ROW */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <h3 className="text-sm font-extrabold tracking-widest text-slate-400 uppercase">Katalog Materi Kurikulum</h3>
                
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  {/* Search Bar */}
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
                    <input
                      type="text"
                      placeholder="Cari materi belajar..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 w-full sm:w-60 transition-colors"
                    />
                  </div>

                  {/* Difficulty Filters */}
                  <div className="flex rounded-xl bg-slate-950 p-1 border border-slate-800">
                    {(["Semua", "Pemula", "Menengah", "Lanjutan"] as const).map((diff) => (
                      <button
                        key={diff}
                        onClick={() => setSelectedDiff(diff)}
                        className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                          selectedDiff === diff 
                            ? "bg-slate-800 text-white" 
                            : "text-slate-500 hover:text-slate-350"
                        }`}
                      >
                        {diff}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* MODULES GRID (DICODING CLASS LAYOUT) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredModules.map((m) => {
                  const isCompleted = completedQuizzes[m.id];
                  
                  return (
                    <div 
                      key={m.id}
                      onClick={() => handleSelectModule(m.id, "detail")}
                      className="group bg-slate-950/55 hover:bg-slate-950 border border-slate-800/80 hover:border-indigo-500/35 rounded-3xl overflow-hidden transition-all duration-300 flex flex-col justify-between cursor-pointer hover:-translate-y-1 shadow-md hover:shadow-xl shadow-slate-950"
                      id={`module-card-${m.id}`}
                    >
                      <div>
                        {/* THUMBNAIL (RICH VISUAL CARD HERO) */}
                        <div className={`relative h-40 bg-linear-to-br ${m.colorClass} p-5 flex flex-col justify-between overflow-hidden border-b border-slate-800 shadow-inner`}>
                          <div className="absolute -right-6 -bottom-6 opacity-20 text-[100px] font-bold select-none group-hover:scale-110 group-hover:rotate-6 transition-transform duration-500">
                            {m.badgeIcon}
                          </div>
                          
                          {/* Top Row Badging */}
                          <div className="flex items-center justify-between">
                            <span className="bg-slate-900/60 backdrop-blur-sm border border-white/5 text-white text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">
                              {m.difficulty}
                            </span>
                            
                            {isCompleted ? (
                              <span className="bg-emerald-500 text-slate-950 text-[9px] font-black px-2 py-0.5 rounded-full flex items-center gap-1 shadow">
                                <CheckCircle className="h-3 w-3" />
                                LULUS KELAS
                              </span>
                            ) : (
                              <span className="bg-slate-900/40 backdrop-blur-sm text-slate-200 text-[9px] px-2 py-0.5 rounded-full flex items-center gap-1">
                                <Clock className="h-3 w-3 text-slate-400" />
                                {m.duration}
                              </span>
                            )}
                          </div>

                          {/* Large Center/Bottom Title Symbol */}
                          <div className="space-y-1 z-10">
                            <span className="text-xl sm:text-2xl filter drop-shadow">{m.badgeIcon}</span>
                            <h4 className="text-sm font-black text-white group-hover:text-emerald-300 transition-colors tracking-tight leading-snug">
                              {m.title}
                            </h4>
                          </div>
                        </div>

                        {/* DESKRIPSI & INFO BODY */}
                        <div className="p-5 space-y-3">
                          <p className="text-xs text-slate-400 font-sans leading-relaxed line-clamp-2">
                            {m.shortDescription}
                          </p>
                          
                          {/* Capaian Bullet Minimalist Preview */}
                          <div className="space-y-1 pt-2">
                            <span className="text-[9px] uppercase tracking-wider font-extrabold text-slate-500 block">TARGET UTAMA</span>
                            <div className="flex items-center gap-1 text-slate-300">
                              <Target className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                              <span className="text-[10px] text-slate-300 truncate font-medium">
                                {m.targetCapaian[0]}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* CARD FOOTER INTERACTIVE ACTION */}
                      <div className="p-5 pt-0 flex items-center justify-between mt-auto">
                        <span className="text-[10px] text-slate-500 font-mono">Status: {isCompleted ? "Selesai" : "Tersedia Bebas"}</span>
                        <div className="text-xs font-bold text-indigo-400 flex items-center gap-1 group-hover:text-indigo-300 transition-colors">
                          Detail Materi ➔
                        </div>
                      </div>
                    </div>
                  );
                })}

                {filteredModules.length === 0 && (
                  <div className="col-span-full py-16 text-center text-slate-500 bg-slate-950/20 border border-slate-800 rounded-3xl">
                    <BookOpen className="h-8 w-8 text-slate-700 mx-auto mb-2" />
                    <p className="text-xs font-mono">Tidak menemukan materi pembelajaran yang cocok.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* STATE 2: DETAIL VIEW (Coursera / Dicoding Style Module Landing Page) */}
          {viewState === "detail" && (
            <motion.div
              key="detail"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6"
            >
              <button
                onClick={() => setViewState("catalog")}
                className="flex items-center space-x-1 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Kembali ke Katalog Kelas</span>
              </button>

              {/* MODULE LANDING PAGE HEADER BANNER */}
              <div className="bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl">
                <div className={`p-6 sm:p-8 bg-linear-to-br ${currentModule.colorClass} relative overflow-hidden`}>
                  <div className="absolute -right-10 -bottom-10 opacity-20 text-[180px] font-bold select-none rotate-12">
                    {currentModule.badgeIcon}
                  </div>
                  
                  <div className="relative z-10 space-y-3 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="bg-black/35 backdrop-blur-sm text-white uppercase text-[9px] font-black px-3 py-1 rounded-full tracking-wider border border-white/5">
                        {currentModule.difficulty}
                      </span>
                      <span className="bg-black/20 backdrop-blur-sm text-slate-100 text-[10px] font-bold px-3 py-1 rounded-full">
                        ⏱️ {currentModule.duration} Total Belajar
                      </span>
                    </div>

                    <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-tight">
                      {currentModule.title}
                    </h2>
                    
                    <p className="text-xs sm:text-sm text-white/90 leading-relaxed font-sans max-w-xl">
                      {currentModule.description}
                    </p>
                  </div>
                </div>

                {/* THREE SUMMARY DATA BOXES */}
                <div className="grid grid-cols-1 md:grid-cols-3 border-t border-slate-800 bg-slate-955 p-6 gap-6">
                  
                  {/* Target Capaian */}
                  <div className="space-y-3 md:col-span-2">
                    <h4 className="text-xs font-black tracking-wider text-indigo-400 flex items-center gap-1.5 uppercase">
                      <Target className="h-4 w-4" />
                      Target Capaian Belajar (Skills)
                    </h4>
                    <ul className="space-y-2">
                      {currentModule.targetCapaian.map((item, index) => (
                        <li key={index} className="flex items-start gap-2 text-xs text-slate-300 leading-relaxed">
                          <CheckCircle className="h-4.5 w-4.5 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Learning Path Step List */}
                  <div className="space-y-3 border-t md:border-t-0 md:border-l border-slate-800 pt-6 md:pt-0 md:pl-6">
                    <h4 className="text-xs font-black tracking-wider text-teal-400 flex items-center gap-1.5 uppercase">
                      <Compass className="h-4 w-4" />
                      Kurikulum Learning Path
                    </h4>
                    <div className="space-y-2">
                      {currentModule.learningPath.map((step, index) => (
                        <div key={index} className="flex items-center gap-2.5 text-xs text-slate-400">
                          <span className="h-5 w-5 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center font-mono text-[9px] font-bold shrink-0">
                            {index + 1}
                          </span>
                          <span className="truncate">{step}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

                {/* BIG CALL TO ACTION FOOTER BAR */}
                <div className="border-t border-slate-800 p-6 bg-slate-950/75 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="text-left">
                    <span className="text-[10px] text-slate-500 uppercase tracking-widest font-black block">Status Progres Anda</span>
                    <span className="text-xs text-slate-300 font-bold">
                      {completedQuizzes[currentModule.id] ? "Lulus dengan Nilai Sempurna ✓" : "Belum Belajar / Sedang Berjalan"}
                    </span>
                  </div>

                  <button
                    onClick={() => setViewState("active-learning")}
                    className="bg-indigo-600 hover:bg-indigo-500 active:scale-[0.98] transition-all text-white font-extrabold text-xs px-8 py-3 rounded-2xl flex items-center justify-center gap-2 border border-indigo-400/20 cursor-pointer shadow-lg shadow-indigo-950"
                  >
                    <span>Belajar Sekarang</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* STATE 3: ACTIVE-LEARNING CORE STUDY PLAYER */}
          {viewState === "active-learning" && (
            <motion.div
              key="active-learning"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col h-full overflow-hidden"
            >
              <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
                
                {/* STICKY LEFT LEARNING OUTLINE TIMELINE BAR (280px) */}
                {isSidebarOpen && (
                  <div className="w-full lg:w-72 border-r border-slate-800 bg-slate-950 p-4 shrink-0 flex flex-col justify-between overflow-y-auto">
                    <div className="space-y-4">
                      
                      {/* Return to Landing Detail button & Collapse toggle */}
                      <div className="flex items-center justify-between gap-2">
                        <button
                          onClick={() => setViewState("detail")}
                          className="flex items-center space-x-1.5 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
                        >
                          <ArrowLeft className="h-3.5 w-3.5" />
                          <span>Kembali ke Detail</span>
                        </button>
                        <button
                          onClick={() => setIsSidebarOpen(false)}
                          className="p-1.5 hover:bg-slate-900 rounded-lg text-slate-450 hover:text-white transition-colors cursor-pointer lg:flex hidden"
                          title="Sembunyikan Menu"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="pb-3 border-b border-slate-905 flex items-center justify-between gap-2">
                        <div>
                          <span className="text-[9px] uppercase tracking-widest text-[10px] text-indigo-400 font-bold block">KELAS BERJALAN</span>
                          <h3 className="text-sm font-black text-white tracking-tight mt-0.5 line-clamp-1">{currentModule.title}</h3>
                        </div>
                        {/* Mobile close button */}
                        <button
                          onClick={() => setIsSidebarOpen(false)}
                          className="p-1.5 hover:bg-slate-900 rounded-lg text-slate-450 hover:text-white transition-colors cursor-pointer lg:hidden flex"
                          title="Sembunyikan Menu"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>

                      {/* Timeline Navigation List */}
                      <div className="space-y-2">
                        {currentModule.subMateris.map((sub, idx) => {
                          const isCurrent = activeStepIdx === idx;
                          const isPassed = idx < activeStepIdx;
                          return (
                            <button
                              key={idx}
                              onClick={() => {
                                setActiveStepIdx(idx);
                                setSelectedAns(null);
                                setQuizSubmitted(false);
                              }}
                              className={`w-full text-left p-2.5 rounded-xl border text-xs transition-all flex items-start gap-2.5 cursor-pointer ${
                                isCurrent 
                                  ? "bg-slate-900 border-indigo-505/30 text-white shadow font-semibold" 
                                  : isPassed 
                                    ? "bg-slate-950 text-slate-400 border-slate-900/60" 
                                    : "bg-slate-950/20 border-transparent text-slate-500 hover:text-slate-300"
                              }`}
                            >
                              <span className={`h-4.5 w-4.5 rounded-full flex items-center justify-center font-mono text-[9px] shrink-0 font-bold ${
                                isCurrent 
                                  ? "bg-indigo-400 text-slate-955"  /* Changed text-slate-950 to text-slate-955 for contrast protection */
                                  : isPassed 
                                    ? "bg-emerald-500/20 text-emerald-405 border border-emerald-500/30" 
                                    : "bg-slate-900 text-slate-600"
                              }`}>
                                {isPassed ? "✓" : idx + 1}
                              </span>
                              <span className="truncate">{sub.title}</span>
                            </button>
                          );
                        })}

                        {/* Quiz Step Node button */}
                        <button
                          onClick={() => {
                            setActiveStepIdx(currentModule.subMateris.length);
                            setSelectedAns(null);
                            setQuizSubmitted(false);
                          }}
                          className={`w-full text-left p-2.5 rounded-xl border text-xs transition-all flex items-start gap-2.5 cursor-pointer ${
                            activeStepIdx === currentModule.subMateris.length 
                              ? "bg-slate-900 border-yellow-500/30 text-white shadow font-semibold" 
                              : "bg-slate-950/20 border-transparent text-slate-500 hover:text-slate-200"
                          }`}
                        >
                          <span className={`h-4.5 w-4.5 rounded-full flex items-center justify-center font-mono text-[9px] shrink-0 font-bold ${
                            activeStepIdx === currentModule.subMateris.length 
                              ? "bg-yellow-405 text-slate-955" 
                              : completedQuizzes[currentModule.id]
                                ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                                : "bg-slate-900 text-slate-605"
                          }`}>
                            {completedQuizzes[currentModule.id] ? "✓" : "?"}
                          </span>
                          <span className="truncate">Latihan Studi Kasus</span>
                        </button>
                      </div>

                    </div>

                    {/* Small Info Legal badge */}
                    <div className="pt-4 border-t border-slate-900 mt-6 text-[9.5px] text-slate-500 flex items-center gap-1">
                      <ShieldCheck className="h-3 w-3 text-slate-500" />
                      <span>Lulus Kuis = Klaim Lencana Usaha</span>
                    </div>
                  </div>
                )}

                {/* STUDY PLAYER CONTENT WORKSPACE (SCROLLABLE RIGHT/CENTER) */}
                <div className="flex-1 bg-slate-900/40 p-5 sm:p-6 overflow-y-auto flex flex-col justify-between">
                  
                  <div className="space-y-6">
                    
                    {/* Top Work Progress Bar */}
                    <div className="space-y-2 pb-4 border-b border-slate-800">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] font-mono font-bold text-slate-450 tracking-wider font-semibold">
                        <button
                          onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                          className="bg-indigo-600/10 hover:bg-indigo-600/20 active:scale-95 border border-indigo-500/30 px-3 py-1.5 rounded-xl text-indigo-400 flex items-center gap-1.5 cursor-pointer transition-all self-start font-black text-xs"
                          title={isSidebarOpen ? "Sembunyikan Menu" : "Tampilkan Menu Belajar"}
                        >
                          {isSidebarOpen ? <X className="h-3.5 w-3.5" /> : <Menu className="h-3.5 w-3.5" />}
                          <span>{isSidebarOpen ? "Tutup Menu" : "Buka Menu Belajar"}</span>
                        </button>
                        
                        <div className="flex items-center justify-between sm:justify-end gap-3 grow w-full sm:w-auto font-mono text-[11px] font-bold text-slate-450 tracking-wider">
                          <span>PERSENTASE LANGKAH MODUL</span>
                          <span className="bg-slate-950 px-2 py-0.5 rounded border border-slate-800 text-indigo-400">
                            {activeStepIdx < currentModule.subMateris.length 
                              ? `Langkah ${activeStepIdx + 1} dari ${currentModule.subMateris.length + 1}`
                              : "Latihan Praktik Terakhir"
                            }
                          </span>
                        </div>
                      </div>
                      
                      <div className="w-full bg-slate-950 h-1.5 border border-slate-800 rounded-full overflow-hidden mt-1">
                        <div 
                          className="bg-linear-to-r from-teal-400 to-indigo-500 h-full transition-all duration-300"
                          style={{ 
                            width: `${((activeStepIdx + (quizSubmitted ? 1 : 0)) / (currentModule.subMateris.length + 1)) * 100}%` 
                          }}
                        ></div>
                      </div>
                    </div>

                    {/* MAIN READING AREA WITH FLUID TRANSITION */}
                    <AnimatePresence mode="wait">
                      {activeStepIdx < currentModule.subMateris.length ? (
                        
                        // SUB MATERI TEXT CARD SLIDE
                        <motion.div
                          key={`material-m-${activeStepIdx}`}
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -5 }}
                          className="space-y-5"
                        >
                          <div className="space-y-1">
                            <span className="text-[10px] text-teal-400 font-bold uppercase tracking-widest block font-mono">
                              Sub-Bab {activeStepIdx + 1}
                            </span>
                            <h3 className="text-base sm:text-lg font-extrabold text-slate-100 italic leading-snug">
                              &quot;{currentModule.subMateris[activeStepIdx].title}&quot;
                            </h3>
                            <p className="text-xs text-slate-450 font-medium italic mt-0.5">
                              {currentModule.subMateris[activeStepIdx].shortIntro}
                            </p>
                          </div>

                          {/* Body Text Area */}
                          <div className="bg-slate-950/45 p-5 border border-slate-800 rounded-2xl text-xs sm:text-sm text-slate-300 whitespace-pre-wrap leading-relaxed space-y-4 max-w-3xl font-sans">
                            {currentModule.subMateris[activeStepIdx].body}
                          </div>

                          {/* Video Guide Component Block */}
                          {currentModule.youtubeId && activeStepIdx === 0 && (
                            <div className="max-w-xl border border-orange-500/10 rounded-2xl bg-slate-950 p-4 space-y-3.5">
                              <div className="flex items-center space-x-2.5">
                                <div className="h-8.5 w-8.5 rounded-xl bg-orange-500/15 flex items-center justify-center text-orange-500 shrink-0">
                                  <Play className="h-4 w-4 fill-orange-500 text-orange-500" />
                                </div>
                                <div className="text-xs">
                                  <h5 className="font-extrabold text-white leading-tight">{currentModule.youtubeTitle}</h5>
                                  <p className="text-[10px] text-slate-500">Video tutorial terpilih dari kreator keuangan digital</p>
                                  {/* Actually wait, check if text-white and text-slate-550 are used correctly here for light/dark themes */}
                                </div>
                              </div>

                              {selectedYt ? (
                                <div className="relative pb-[56.25%] h-0 rounded-xl overflow-hidden border border-slate-800">
                                  <iframe
                                    src={currentModule.youtubeId?.includes("?") 
                                      ? `https://www.youtube.com/embed/${currentModule.youtubeId}&autoplay=1` 
                                      : `https://www.youtube.com/embed/${currentModule.youtubeId}?autoplay=1`}
                                    title="Video Player Course"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                    className="absolute top-0 left-0 w-full h-full border-0"
                                  ></iframe>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setSelectedYt(currentModule.youtubeId!)}
                                  className="w-full py-2 bg-orange-500 hover:bg-orange-600 active:scale-[0.99] text-white text-[10px] font-bold rounded-xl uppercase tracking-wider transition-all cursor-pointer"
                                >
                                  Tonton Video Tutorial Kelas 🎗
                                </button>
                              )}
                            </div>
                          )}

                        </motion.div>
                      ) : (
                        
                        // STUDY QUIZ FORM SLIDE
                        <motion.div
                          key="material-quiz"
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -5 }}
                          className="space-y-4"
                        >
                          <div className="space-y-1">
                            <span className="text-[10px] text-yellow-500 font-bold uppercase tracking-widest block font-mono">
                              Kelulusan Modul Usaha Berjalan
                            </span>
                            <h3 className="text-base sm:text-lg font-extrabold text-slate-100 flex items-center gap-2">
                              {currentModule.practiceScenario.title}
                            </h3>
                          </div>

                          <div className="bg-slate-950/45 p-5 border border-slate-800 rounded-2xl space-y-4 max-w-3xl">
                            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed italic bg-slate-900/60 p-4 rounded-xl border border-slate-800/60">
                              &quot;{currentModule.practiceScenario.instructions}&quot;
                            </p>
                            
                            <p className="text-xs sm:text-sm font-black text-white pt-1">
                              {currentModule.practiceScenario.question}
                            </p>

                            <div className="space-y-2.5 pt-2">
                              {currentModule.practiceScenario.options.map((opt, oIdx) => {
                                const isSelected = selectedAns === oIdx;
                                const isCorrectOption = oIdx === currentModule.practiceScenario.correctIndex;
                                return (
                                  <button
                                    key={oIdx}
                                    onClick={() => handleOptionClick(oIdx)}
                                    className={`w-full text-left p-4 rounded-xl text-xs sm:text-sm border transition-all flex items-start gap-2.5 cursor-pointer ${
                                      isSelected
                                        ? quizSubmitted
                                          ? isCorrectOption
                                            ? "bg-green-950/40 border-green-500 text-green-300 font-bold"
                                            : "bg-red-950/40 border-red-500 text-red-300 font-bold"
                                          : "bg-slate-900 border-indigo-500 text-indigo-300 font-bold shadow"
                                        : quizSubmitted && isCorrectOption
                                          ? "bg-green-950/30 border-green-800 text-green-305 font-bold animate-pulse"
                                          : "bg-slate-950/45 hover:bg-slate-950 border-slate-800 text-slate-350 hover:text-white"
                                    }`}
                                    disabled={quizSubmitted}
                                  >
                                    <span className="font-mono text-slate-500 font-black">{oIdx === 0 ? "A" : oIdx === 1 ? "B" : "C"}.</span>
                                    <span>{opt}</span>
                                  </button>
                                );
                              })}
                            </div>

                            {/* Quiz Results Feedback bar */}
                            {quizSubmitted && (
                              <motion.div
                                initial={{ opacity: 0, y: -5 }}
                                animate={{ opacity: 1, y: 0 }}
                                className={`p-4 rounded-xl border flex items-start gap-3 text-xs leading-relaxed ${
                                  selectedAns === currentModule.practiceScenario.correctIndex
                                    ? "bg-green-950/40 border-green-500/20 text-green-300"
                                    : "bg-red-950/40 border-red-500/20 text-red-350"
                                }`}
                              >
                                {selectedAns === currentModule.practiceScenario.correctIndex ? (
                                  <Check className="h-5 w-5 bg-green-500 text-slate-950 rounded-full p-0.5 shrink-0 mt-0.5" />
                                ) : (
                                  <AlertCircle className="h-5 w-5 text-red-400 shrink-0 mt-0.5" />
                                )}
                                <div className="space-y-1">
                                  <strong className="block text-sm">
                                    {selectedAns === currentModule.practiceScenario.correctIndex 
                                      ? "Jawaban Anda Benar! +1 Streak Hari Belajar 🎉" 
                                      : "Ups, Jawaban Kurang Tepat. Mari Coba Lagi!"}
                                  </strong>
                                  <p className="text-[11px] leading-relaxed text-slate-300">
                                    {currentModule.practiceScenario.explanation}
                                  </p>
                                </div>
                              </motion.div>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* BOTTOM FOOTER NAVIGATION PANEL */}
                  <div className="flex items-center justify-between border-t border-slate-800/80 pt-4 mt-6">
                    <button
                      onClick={handlePrevStep}
                      className={`px-4 py-2 border border-slate-800 rounded-xl text-xs text-slate-300 hover:bg-slate-800 active:scale-95 transition-all cursor-pointer ${
                        activeStepIdx === 0 ? "opacity-30 pointer-events-none" : ""
                      }`}
                    >
                      Kembali
                    </button>

                    {activeStepIdx < currentModule.subMateris.length ? (
                      <button
                        onClick={handleNextStep}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-5 py-2 rounded-xl flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer shadow-md shadow-indigo-950"
                      >
                        <span>Selanjutnya</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    ) : (
                      !quizSubmitted ? (
                        <button
                          onClick={handleSubmitQuiz}
                          disabled={selectedAns === null}
                          className={`px-6 py-2.5 rounded-xl text-xs font-bold transition-all shadow ${
                            selectedAns === null 
                              ? "bg-slate-800 border-slate-705 text-slate-500 cursor-not-allowed" 
                              : "bg-linear-to-r from-emerald-600 to-teal-500 hover:scale-[1.03] text-white cursor-pointer hover:shadow-emerald-900/30"
                          }`}
                        >
                          Kirim & Nilai Kerja Usaha 🚀
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            // Reset state and exit player back to library catalog with updated stars progress
                            setViewState("catalog");
                            setSelectedAns(null);
                            setQuizSubmitted(false);
                          }}
                          className="px-6 py-2.5 bg-indigo-608 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-all shadow cursor-pointer active:scale-95"
                        >
                          Selesai, Kembali ke Katalog ➔
                        </button>
                      )
                    )}
                  </div>

                </div>

              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>

    </div>
  );
}
