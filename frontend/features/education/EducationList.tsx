"use client";

import React, { useEffect, useId, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, CircleAlert, PlayCircle, Search } from "lucide-react";
import { useChatStore } from "../chat/chatStore";
import { computeTotals } from "@/lib/ledger";
import { consecutiveDays, localISODate } from "@/lib/period";
import { userKey, readJSON, isDemoAccount } from "@/lib/userStorage";
import PanelLayout from "../workspace/PanelLayout";
import GuillocheLine from "../workspace/GuillocheLine";

interface SubMateri {
  title: string;
  shortIntro: string;
  body: string;
}

interface Module {
  id: string;
  title: string;
  badgeName: string;
  duration: string;
  description: string;
  shortDescription: string;
  difficulty: "Pemula" | "Menengah" | "Lanjutan";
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

export const EDUCATION_MODULES: Module[] = [
  {
    id: "lit-dasar",
    title: "Literasi Keuangan Dasar UMKM",
    badgeName: "Pahlawan Finansial",
    duration: "10 Menit",
    description: "Kuasai seni mematikan kesalahan #1 warung: mencampur kas rumah tangga dan modal usaha. Melalui materi ini, Anda akan dibimbing cara mengambil gaji diri sendiri dari warung secara sehat akuntansi.",
    shortDescription: "Cara memisahkan keuangan rumah tangga dan modal usaha warung agar tidak bocor halus.",
    difficulty: "Pemula",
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
    badgeName: "Ahli HPP",
    duration: "15 Menit",
    description: "Pelajari rumus menghitung HPP agar tidak lagi merugi gara-gara salah tebak harga jualan. Pahami perbedaan mendasar antara Margin dan Markup agar persentase keuntungan warung tetap terjaga.",
    shortDescription: "Pahami cara menghitung Harga Pokok Penjualan agar penentuan harga jualan selalu memberikan untung.",
    difficulty: "Pemula",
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
    badgeName: "UMKM Halal",
    duration: "12 Menit",
    description: "Cara praktis membuat NIB gratis dan mengurus sertifikasi halal untuk melipatgandakan kepercayaan konsumen. Temukan juga taktik jitu mengajukan Kredit Usaha Rakyat (KUR) bank berbunga bersubsidi.",
    shortDescription: "Panduan menerbitkan NIB (Nomor Induk Berusaha) gratis lewat HP dan cara mendapat modal perbankan.",
    difficulty: "Menengah",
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
    badgeName: "Raja Cashflow",
    duration: "10 Menit",
    description: "Ketahui cara memutar kas kasir agar tidak terjebak dalam krisis uang tunai mendadak. Atur batas aman utang pelanggan / kas bon jualan agar likuiditas usaha tidak terganggu.",
    shortDescription: "Trik mengendalikan peredaran uang kas fisik agar kasir toko tidak pernah kosong pas belanja logistik.",
    difficulty: "Menengah",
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
    badgeName: "Raksasa Scale-up",
    duration: "18 Menit",
    description: "Tingkatkan kelas warung Anda menjadi jaringan warung digital mumpuni dan menjalin kemitraan investasi. Buat Standar Operasional Prosedur (SOP) rasa jualan porsi agar rasa tetap otentik.",
    shortDescription: "Taktik menduplikasi cabang usaha, mempekerjakan karyawan, dan mengontrol kas multi-warung.",
    difficulty: "Lanjutan",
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

const LEGACY_QUIZ_KEY = "wargafinance_quizzes_completed";
const DIFFICULTIES = ["Semua", "Pemula", "Menengah", "Lanjutan"] as const;
type Difficulty = (typeof DIFFICULTIES)[number];
type ViewState = "catalog" | "detail" | "active-learning";

// Learning progress is stored per account, like the cash book
function useLearningProgress(email: string | null, isDemo: boolean) {
  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const [days, setDays] = useState<string[]>([]);

  useEffect(() => {
    if (!email || typeof window === "undefined") return;
    const quizKey = userKey(email, "quizzes");
    let saved = readJSON<Record<string, boolean> | null>(localStorage, quizKey, null);
    // Older versions kept one device-wide record; only the demo account inherits it
    if (!saved && isDemo) saved = readJSON<Record<string, boolean>>(localStorage, LEGACY_QUIZ_KEY, {});
    setCompleted(saved && typeof saved === "object" ? saved : {});
    const savedDays = readJSON<string[]>(localStorage, userKey(email, "learning_days"), []);
    setDays(Array.isArray(savedDays) ? savedDays : []);
  }, [email, isDemo]);

  const markPassed = (moduleId: string) => {
    if (!email) return;
    const today = localISODate();
    const nextCompleted = { ...completed, [moduleId]: true };
    const nextDays = days.includes(today) ? days : [...days, today];
    setCompleted(nextCompleted);
    setDays(nextDays);
    localStorage.setItem(userKey(email, "quizzes"), JSON.stringify(nextCompleted));
    localStorage.setItem(userKey(email, "learning_days"), JSON.stringify(nextDays));
  };

  return { completed, days, markPassed };
}

export default function EducationList() {
  const { transactions, user } = useChatStore();
  const isDemo = isDemoAccount(user?.email);
  const { completed: completedQuizzes, days: learningDays, markPassed } = useLearningProgress(user?.email ?? null, isDemo);

  const [viewState, setViewState] = useState<ViewState>("catalog");
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [selectedModuleId, setSelectedModuleId] = useState<string>("lit-dasar");
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [selectedYt, setSelectedYt] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDiff, setSelectedDiff] = useState<Difficulty>("Semua");
  const [selectedAns, setSelectedAns] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState<boolean>(false);
  const quizName = useId();

  // Business figures only: capital injections and prive are not income/costs
  const { pemasukan: totalPemasukanVal, pengeluaran: totalPengeluaranVal } = computeTotals(transactions);

  // Rule-based suggestion from the owner's own cash book
  const getRecommendation = () => {
    if (transactions.length === 0) {
      return {
        moduleSuggestId: "lit-dasar",
        reason: "Belum mendeteksi pembukuan aktif. Modul Literasi Keuangan Dasar direkomendasikan untuk menata pondasi toko perdana!",
      };
    }
    const ratio = totalPengeluaranVal / (totalPemasukanVal || 1);
    if (ratio > 0.8) {
      return {
        moduleSuggestId: "cash-flow",
        reason: "Deteksi Pengeluaran Sangat Tinggi! Kas Anda terancam menipis. Sangat mendesak mempelajari 'Manajemen Arus Kas' untuk mengendalikan kebocoran uang toko.",
      };
    }
    const bahanBakuSum = transactions
      .filter((tx) => tx.kategori === "bahan_baku" || tx.kategori === "belanja_bahan")
      .reduce((s, tx) => s + tx.nominal, 0);
    if (bahanBakuSum > totalPemasukanVal * 0.4) {
      return {
        moduleSuggestId: "harga-jual",
        reason: "Biaya Bahan Baku dominan! Sangat disarankan mempelajari 'Penetapan Harga Jual & HPP' agar persentase keuntungan penjualan Anda tidak merugi.",
      };
    }
    if (transactions.length > 5 && totalPemasukanVal > 1000000) {
      return {
        moduleSuggestId: "scale-up",
        reason: "Performa Warung Stabil & Mantap! Anda siap melangkah lebih maju. Pelajari modul 'Scale Up & Strategi Ekspansi' untuk memperluas jangkauan!",
      };
    }
    return {
      moduleSuggestId: "legalisasi",
      reason: "Catatan keuangan tercatat rapi. Kembangkan bisnis Anda ke status resmi dengan modul 'Legalisasi Usaha & KUR' untuk meyakinkan perbankan!",
    };
  };

  const recommendation = getRecommendation();
  const currentModule = EDUCATION_MODULES.find((m) => m.id === selectedModuleId) || EDUCATION_MODULES[0];
  const stepCount = currentModule.subMateris.length + 1; // lessons + the practice quiz
  const onQuiz = activeStepIdx >= currentModule.subMateris.length;
  const quizCorrect = selectedAns === currentModule.practiceScenario.correctIndex;

  const finishedCount = EDUCATION_MODULES.filter((m) => completedQuizzes[m.id]).length;
  const streak = consecutiveDays(learningDays, localISODate());

  const resetQuiz = () => {
    setSelectedAns(null);
    setQuizSubmitted(false);
  };

  const openModule = (id: string, state: ViewState = "detail") => {
    setSelectedModuleId(id);
    setViewState(state);
    setActiveStepIdx(0);
    resetQuiz();
    setSelectedYt(null);
    setOutlineOpen(false);
  };

  const goToStep = (idx: number) => {
    setActiveStepIdx(idx);
    resetQuiz();
    setOutlineOpen(false);
  };

  const handleSubmitQuiz = () => {
    if (selectedAns === null) return;
    setQuizSubmitted(true);
    if (selectedAns === currentModule.practiceScenario.correctIndex) markPassed(currentModule.id);
  };

  const filteredModules = EDUCATION_MODULES.filter((m) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = m.title.toLowerCase().includes(q) || m.description.toLowerCase().includes(q);
    return matchesSearch && (selectedDiff === "Semua" || m.difficulty === selectedDiff);
  });

  const primaryButton =
    "inline-flex h-12 items-center justify-center gap-2 rounded-control bg-accent-belajar px-5 text-base font-semibold text-on-accent hover:bg-accent-belajar-deep";
  const secondaryButton =
    "inline-flex h-12 items-center justify-center gap-2 rounded-control border border-line-strong px-5 text-base font-semibold text-ink hover:bg-surface-sunk";

  // ---------- Field (brown denomination) ----------
  const catalogField = (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold leading-tight">Edukasi Bisnis Warga</h1>
      <p className="text-base text-on-accent-muted">
        Kurikulum finansial siap terap. Pelajari modul pembelajaran secara mandiri, lulus kuis, dan kumpulkan lencana
        penghargaan usaha Anda.
      </p>
      <div className="flex flex-col gap-2 border-t border-white/25 pt-4">
        <p className="flex items-baseline justify-between gap-3 text-base">
          <span className="text-on-accent-muted">Progres belajar</span>
          <span>
            <span className="amount text-amount-note">
              {finishedCount} / {EDUCATION_MODULES.length}
            </span>{" "}
            lulus
          </span>
        </p>
        <GuillocheLine fill={finishedCount / EDUCATION_MODULES.length} />
        <p className="flex items-baseline justify-between gap-3 text-base">
          <span className="text-on-accent-muted">Hari belajar berturut-turut</span>
          <span>
            <span className="amount text-amount-note">{streak}</span> hari
          </span>
        </p>
      </div>
    </div>
  );

  const lessonField = (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={() => setViewState("detail")}
        className="-ml-2 inline-flex h-11 items-center gap-2 self-start rounded-control px-2 text-base font-semibold hover:bg-white/15"
      >
        <ArrowLeft aria-hidden="true" className="h-5 w-5" />
        Kembali ke Detail
      </button>
      <h1 className="text-xl font-bold leading-snug">{currentModule.title}</h1>
      <div className="flex flex-col gap-2">
        <p className="text-base text-on-accent-muted">
          {onQuiz ? "Latihan Praktik Terakhir" : `Langkah ${activeStepIdx + 1} dari ${stepCount}`}
        </p>
        <GuillocheLine fill={(activeStepIdx + 1) / stepCount} />
      </div>
      <button
        type="button"
        onClick={() => setOutlineOpen((o) => !o)}
        aria-expanded={outlineOpen}
        aria-controls="lesson-outline"
        className="flex h-11 items-center justify-between rounded-control border border-white/50 px-3 text-base font-semibold lg:hidden"
      >
        Daftar materi
        <ChevronDown aria-hidden="true" className={`h-5 w-5 motion-safe:transition-transform ${outlineOpen ? "rotate-180" : ""}`} />
      </button>
      <nav id="lesson-outline" aria-label="Daftar materi" className={`${outlineOpen ? "block" : "hidden"} lg:block`}>
        <ol className="flex flex-col gap-1">
          {currentModule.subMateris.map((sub, idx) => {
            const isCurrent = activeStepIdx === idx;
            const isPassed = idx < activeStepIdx;
            return (
              <li key={idx}>
                <button
                  type="button"
                  onClick={() => goToStep(idx)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`flex min-h-11 w-full items-start gap-3 rounded-control px-3 py-2.5 text-left text-base ${
                    isCurrent ? "bg-surface-raised text-accent-belajar-deep font-semibold" : "hover:bg-white/15"
                  }`}
                >
                  <span className="amount w-5 shrink-0 text-amount-note">
                    {isPassed ? <Check aria-label="Selesai" className="h-5 w-5" /> : idx + 1}
                  </span>
                  <span>{sub.title}</span>
                </button>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => goToStep(currentModule.subMateris.length)}
              aria-current={onQuiz ? "step" : undefined}
              className={`flex min-h-11 w-full items-start gap-3 rounded-control px-3 py-2.5 text-left text-base ${
                onQuiz ? "bg-surface-raised text-accent-belajar-deep font-semibold" : "hover:bg-white/15"
              }`}
            >
              <span className="amount w-5 shrink-0 text-amount-note">
                {completedQuizzes[currentModule.id] ? <Check aria-label="Lulus" className="h-5 w-5" /> : stepCount}
              </span>
              <span>Latihan Studi Kasus</span>
            </button>
          </li>
        </ol>
        <p className="mt-4 text-sm text-on-accent-muted">Lulus Kuis = Klaim Lencana Usaha</p>
      </nav>
    </div>
  );

  // ---------- Content ----------
  const catalog = (
    <div className="mx-auto flex max-w-4xl flex-col gap-8 px-4 pb-10 pt-6 lg:px-10 lg:pt-8">
      <section aria-labelledby="rekomendasi-title" className="flex flex-col gap-3 rounded-sheet bg-accent-belajar-tint p-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="rekomendasi-title" className="text-lg font-bold text-accent-belajar-deep">
            Rekomendasi Jalur Belajar Personal
          </h2>
          <p className="mt-1 max-w-[60ch] text-base">{recommendation.reason}</p>
        </div>
        <button type="button" onClick={() => openModule(recommendation.moduleSuggestId)} className={`${primaryButton} shrink-0`}>
          Pelajari Sekarang
          <ArrowRight aria-hidden="true" className="h-5 w-5" />
        </button>
      </section>

      <section aria-labelledby="katalog-title" className="flex flex-col gap-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h2 id="katalog-title" className="text-xl font-bold">
            Katalog Materi Kurikulum
          </h2>
          <div className="relative sm:w-64">
            <label htmlFor="cari-materi" className="sr-only">
              Cari materi belajar
            </label>
            <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
            <input
              id="cari-materi"
              type="search"
              placeholder="Cari materi belajar..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-12 w-full rounded-control border-[1.5px] border-line-strong bg-surface-raised pl-10 pr-3 text-base outline-none focus:border-accent-belajar"
            />
          </div>
        </div>
        <div role="group" aria-label="Tingkat kesulitan" className="flex flex-wrap gap-2">
          {DIFFICULTIES.map((diff) => (
            <button
              key={diff}
              type="button"
              aria-pressed={selectedDiff === diff}
              onClick={() => setSelectedDiff(diff)}
              className={`h-10 rounded-full px-4 text-sm font-semibold ${
                selectedDiff === diff
                  ? "bg-accent-belajar text-on-accent"
                  : "border border-line-strong bg-surface-raised text-ink hover:border-accent-belajar"
              }`}
            >
              {diff}
            </button>
          ))}
        </div>

        {filteredModules.length === 0 ? (
          <p className="rounded-sheet bg-surface-raised p-6 text-base text-ink-muted">Tidak menemukan materi pembelajaran yang cocok.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredModules.map((m) => {
              const isCompleted = !!completedQuizzes[m.id];
              return (
                <li key={m.id} id={`module-card-${m.id}`} className="relative flex flex-col gap-2 rounded-sheet bg-surface-raised p-5 hover:bg-accent-belajar-tint">
                  <p className="text-sm text-ink-muted">
                    {m.difficulty} · {m.duration}
                  </p>
                  <h3 className="text-lg font-bold leading-snug">
                    <button
                      type="button"
                      onClick={() => openModule(m.id)}
                      className="text-left after:absolute after:inset-0 after:rounded-sheet after:content-[''] focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-offset-2 focus-visible:after:outline-ink"
                    >
                      {m.title}
                    </button>
                  </h3>
                  <p className="text-base text-ink-muted">{m.shortDescription}</p>
                  <p className="mt-auto flex items-center justify-between gap-3 pt-2 text-sm font-semibold">
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1.5 text-income">
                        <Check aria-hidden="true" className="h-4 w-4" />
                        Selesai · Lencana {m.badgeName}
                      </span>
                    ) : (
                      <span className="text-ink-muted">Status: Tersedia Bebas</span>
                    )}
                    <span aria-hidden="true" className="inline-flex items-center gap-1 text-accent-belajar">
                      Detail Materi
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );

  const detail = (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 pb-10 pt-4 lg:px-10 lg:pt-8">
      <button
        type="button"
        onClick={() => setViewState("catalog")}
        className="-ml-2 inline-flex h-11 items-center gap-2 self-start rounded-control px-2 text-base font-semibold text-accent-belajar hover:bg-accent-belajar-tint"
      >
        <ArrowLeft aria-hidden="true" className="h-5 w-5" />
        Kembali ke Katalog Kelas
      </button>
      <div className="flex flex-col gap-2">
        <p className="text-sm text-ink-muted">
          {currentModule.difficulty} · {currentModule.duration} Total Belajar
        </p>
        <h2 className="text-2xl font-bold leading-tight">{currentModule.title}</h2>
        <p className="max-w-[65ch] text-base leading-relaxed">{currentModule.description}</p>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby="capaian-title">
          <h3 id="capaian-title" className="text-lg font-bold">
            Target Capaian Belajar
          </h3>
          <ul className="mt-2 flex flex-col gap-2">
            {currentModule.targetCapaian.map((item, index) => (
              <li key={index} className="flex items-start gap-2 text-base">
                <Check aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-income" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="urutan-title">
          <h3 id="urutan-title" className="text-lg font-bold">
            Urutan Materi
          </h3>
          <ol className="mt-2 flex flex-col gap-2">
            {currentModule.learningPath.map((step, index) => (
              <li key={index} className="flex items-baseline gap-3 text-base">
                <span className="amount w-5 shrink-0 text-amount-note text-accent-belajar">{index + 1}</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-base">
          <span className="text-ink-muted">Status Progres Anda: </span>
          <span className="font-semibold">
            {completedQuizzes[currentModule.id]
              ? `Lulus dengan Nilai Sempurna · Lencana ${currentModule.badgeName}`
              : "Belum Belajar / Sedang Berjalan"}
          </span>
        </p>
        <button type="button" onClick={() => openModule(currentModule.id, "active-learning")} className={primaryButton}>
          Belajar Sekarang
          <ArrowRight aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>
    </div>
  );

  const sub = currentModule.subMateris[activeStepIdx];
  const lesson = (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 pb-10 pt-6 lg:px-10 lg:pt-8">
      {!onQuiz ? (
        <article aria-labelledby="materi-title" className="flex flex-col gap-4">
          <h2 id="materi-title" className="text-2xl font-bold leading-tight">
            {sub.title}
          </h2>
          <p className="max-w-[65ch] text-lg leading-relaxed text-ink-muted">{sub.shortIntro}</p>
          <div className="max-w-[65ch] whitespace-pre-wrap text-base leading-relaxed">{sub.body}</div>

          {currentModule.youtubeId && activeStepIdx === 0 && (
            <section aria-labelledby="video-title" className="flex max-w-xl flex-col gap-3 rounded-sheet bg-surface-raised p-4">
              <div>
                <h3 id="video-title" className="text-base font-bold">
                  {currentModule.youtubeTitle}
                </h3>
                <p className="text-sm text-ink-muted">Video tutorial terpilih dari kreator keuangan digital</p>
              </div>
              {selectedYt ? (
                <div className="relative h-0 overflow-hidden rounded-control pb-[56.25%]">
                  <iframe
                    src={
                      currentModule.youtubeId.includes("?")
                        ? `https://www.youtube.com/embed/${currentModule.youtubeId}&autoplay=1`
                        : `https://www.youtube.com/embed/${currentModule.youtubeId}?autoplay=1`
                    }
                    title={currentModule.youtubeTitle || "Video tutorial"}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="absolute left-0 top-0 h-full w-full border-0"
                  />
                </div>
              ) : (
                <button type="button" onClick={() => setSelectedYt(currentModule.youtubeId!)} className={secondaryButton}>
                  <PlayCircle aria-hidden="true" className="h-5 w-5" />
                  Tonton Video Tutorial Kelas
                </button>
              )}
            </section>
          )}
        </article>
      ) : (
        <article aria-labelledby="kuis-title" className="flex flex-col gap-4">
          <h2 id="kuis-title" className="text-2xl font-bold leading-tight">
            {currentModule.practiceScenario.title}
          </h2>
          <p className="max-w-[65ch] rounded-sheet bg-surface-sunk p-4 text-base leading-relaxed">
            {currentModule.practiceScenario.instructions}
          </p>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-lg font-bold">{currentModule.practiceScenario.question}</legend>
            {currentModule.practiceScenario.options.map((opt, oIdx) => {
              const isSelected = selectedAns === oIdx;
              const isCorrectOption = oIdx === currentModule.practiceScenario.correctIndex;
              const state = !quizSubmitted
                ? isSelected
                  ? "border-accent-belajar bg-accent-belajar-tint"
                  : "border-line-strong bg-surface-raised hover:border-accent-belajar"
                : isCorrectOption
                  ? "border-income bg-income-tint"
                  : isSelected
                    ? "border-expense bg-expense-tint"
                    : "border-line bg-surface-raised text-ink-muted";
              return (
                <label
                  key={oIdx}
                  className={`flex min-h-12 items-start gap-3 rounded-control border-[1.5px] p-4 text-base has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${state}`}
                >
                  <input
                    type="radio"
                    name={quizName}
                    value={oIdx}
                    checked={isSelected}
                    disabled={quizSubmitted}
                    onChange={() => setSelectedAns(oIdx)}
                    className="mt-1 h-5 w-5 shrink-0 accent-[var(--color-accent-belajar)]"
                  />
                  <span className="flex-1">
                    <span className="font-bold">{String.fromCharCode(65 + oIdx)}.</span> {opt}
                  </span>
                  {quizSubmitted && isCorrectOption && <Check aria-label="Jawaban benar" className="mt-0.5 h-5 w-5 shrink-0 text-income" />}
                  {quizSubmitted && isSelected && !isCorrectOption && (
                    <CircleAlert aria-label="Jawaban Anda" className="mt-0.5 h-5 w-5 shrink-0 text-expense" />
                  )}
                </label>
              );
            })}
          </fieldset>

          {quizSubmitted && (
            <div role="status" className={`rounded-sheet p-4 ${quizCorrect ? "bg-income-tint" : "bg-expense-tint"}`}>
              <p className={`text-lg font-bold ${quizCorrect ? "text-income" : "text-expense"}`}>
                {quizCorrect ? "Jawaban Anda Benar!" : "Ups, Jawaban Kurang Tepat. Mari Coba Lagi!"}
              </p>
              {quizCorrect && <p className="mt-1 text-base leading-relaxed">{currentModule.practiceScenario.explanation}</p>}
            </div>
          )}
        </article>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <button
          type="button"
          onClick={() => goToStep(activeStepIdx - 1)}
          disabled={activeStepIdx === 0}
          className={`${secondaryButton} disabled:invisible`}
        >
          <ArrowLeft aria-hidden="true" className="h-5 w-5" />
          Kembali
        </button>
        {!onQuiz ? (
          <button type="button" onClick={() => goToStep(activeStepIdx + 1)} className={primaryButton}>
            Selanjutnya
            <ArrowRight aria-hidden="true" className="h-5 w-5" />
          </button>
        ) : !quizSubmitted ? (
          <button type="button" onClick={handleSubmitQuiz} disabled={selectedAns === null} className={`${primaryButton} disabled:bg-surface-sunk disabled:text-ink-muted`}>
            Kirim & Nilai Kerja Usaha
          </button>
        ) : quizCorrect ? (
          <button
            type="button"
            onClick={() => {
              setViewState("catalog");
              resetQuiz();
            }}
            className={primaryButton}
          >
            Selesai, Kembali ke Katalog
          </button>
        ) : (
          <button type="button" onClick={resetQuiz} className={primaryButton}>
            Coba Lagi
          </button>
        )}
      </div>
    </div>
  );

  return (
    <PanelLayout
      mode="page"
      fieldLabel={viewState === "active-learning" ? "Materi berjalan" : "Progres belajar"}
      field={viewState === "active-learning" ? lessonField : catalogField}
    >
      {viewState === "catalog" ? catalog : viewState === "detail" ? detail : lesson}
    </PanelLayout>
  );
}
