"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import ChatInterface from "../features/chat/ChatInterface";
import DashboardUI from "../features/dashboard/DashboardUI";
import EducationList from "../features/education/EducationList";
import { useChatStore } from "../features/chat/chatStore";
import { 
  MessageSquare, 
  BarChart3, 
  BookOpen, 
  TrendingUp, 
  Building2, 
  User, 
  LogOut, 
  ShieldAlert, 
  Sparkles, 
  BookMarked, 
  Users, 
  CheckCircle2, 
  ChevronRight,
  ArrowRight,
  Wallet,
  Play,
  Check,
  Award,
  Flame,
  Star,
  Zap,
  DollarSign,
  TrendingDown,
  Lock,
  MessageCircle,
  HelpCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface SimMessage {
  sender: "user" | "ai";
  text: string;
}

const SIMULATION_SCRIPTS: SimMessage[] = [
  { sender: "user", text: "Laku mie ayam 22 mangkok terkumpul 330 ribu" },
  { sender: "ai", text: "Mantap pak! +Rp 330.000 pemasukan penjualan berhasil masuk kas! Target laba harian naik +45% 📈" },
  { sender: "user", text: "Beli gas elpiji & plastik mika 45 ribu untuk bungkus" },
  { sender: "ai", text: "Dicatat! -Rp 45.000 disimpan sebagai pengeluaran operasional warung. Arus kas terpantau kokoh 👍" },
];

export default function Home() {
  const router = useRouter();
  const { user, isHydrated, loadData, logoutUser, targetLaba, transactions } = useChatStore();

  const [activeTab, setActiveTab] = useState<"chat" | "dashboard" | "education">("chat");

  // Simulated Chat Animation States
  const [simStep, setSimStep] = useState(0);
  const [simMessages, setSimMessages] = useState<SimMessage[]>([
    { sender: "ai", text: "Halo! Silakan ketik pengeluaran atau pemasukan warung Anda di sini. Saya akan merangkumnya otomatis!" }
  ]);
  const simIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Hydrate states
  useEffect(() => {
    loadData();
  }, [loadData]);

  // Setup simulated chat to run cleanly without duplicates
  useEffect(() => {
    if (simIntervalRef.current) {
      clearInterval(simIntervalRef.current);
    }
    setSimStep(0);
    setSimMessages([
      { sender: "ai", text: "Halo! Silakan ketik pengeluaran atau pemasukan warung Anda di sini. Saya akan merangkumnya otomatis!" }
    ]);

    simIntervalRef.current = setInterval(() => {
      setSimStep((prev) => {
        const nextStep = (prev + 1) % (SIMULATION_SCRIPTS.length + 1);
        if (nextStep === 0) {
          setSimMessages([
            { sender: "ai", text: "Halo! Silakan ketik pengeluaran atau pemasukan warung Anda di sini. Saya akan merangkumnya otomatis!" }
          ]);
        } else {
          setSimMessages((msgs) => {
            const nextItem = SIMULATION_SCRIPTS[nextStep - 1];
            if (msgs.some((m) => m.text === nextItem.text)) {
              return msgs;
            }
            return [...msgs, nextItem];
          });
        }
        return nextStep;
      });
    }, 4500);

    return () => {
      if (simIntervalRef.current) {
        clearInterval(simIntervalRef.current);
        simIntervalRef.current = null;
      }
    };
  }, []);

  const scrollToSection = () => {
    document.getElementById("tiga-langkah")?.scrollIntoView({ behavior: "smooth" });
  };

  if (!isHydrated) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-slate-950 text-white font-sans">
        <div className="relative">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-teal-500 border-t-transparent shadow-md"></div>
          <Sparkles className="absolute inset-0 m-auto h-6 w-6 text-teal-400 animate-pulse" />
        </div>
        <p className="mt-5 text-xs font-bold tracking-widest text-slate-400 uppercase">Mengaktifkan WargaFinance AI...</p>
      </div>
    );
  }

  // --- CASE 1: USER IS NOT LOGGED IN -> Show Premium Indonesian Landing Page with exactly 8 Modules ---
  if (!user) {
    return (
      <div id="landing-container" className="min-h-screen bg-slate-950 text-slate-100 flex flex-col overflow-x-hidden font-sans relative">
        
        {/* Decorative background grids */}
        <div className="absolute top-0 left-1/4 w-[450px] h-[450px] bg-teal-500/10 rounded-full filter blur-[100px] pointer-events-none"></div>
        <div className="absolute top-[1800px] right-1/4 w-[500px] h-[500px] bg-emerald-500/5 rounded-full filter blur-[120px] pointer-events-none"></div>

        {/* Floating Top navigation row */}
        <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-50 px-6 py-4 shrink-0">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-650 to-teal-500 text-white shadow-lg shadow-emerald-950/40">
                <Wallet className="h-5.5 w-5.5" />
              </div>
              <div>
                <span className="font-extrabold text-lg text-white leading-none block tracking-tight">
                  WargaFinance <span className="text-teal-400">AI</span>
                </span>
                <span className="text-[9px] uppercase font-mono font-black text-slate-400 tracking-wider">
                  Buku Kas & Kelas Bisnis
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <button
                onClick={() => router.push("/login")}
                className="text-slate-300 hover:text-white text-xs font-bold px-4 py-2 hover:bg-slate-900 border border-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                Masuk Toko
              </button>
              <button
                onClick={() => router.push("/register")}
                className="bg-teal-650 hover:bg-teal-555 text-white font-black text-xs px-4.5 py-2.5 rounded-xl transition-all hover:scale-[1.02] shadow-md cursor-pointer"
              >
                Daftar Gratis
              </button>
            </div>
          </div>
        </header>

        {/* MODULE 1: HERO */}
        <section className="relative px-6 pt-16 pb-20 max-w-7xl mx-auto z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 text-left space-y-6">
            <div className="inline-flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3.5 py-1.5 text-xs text-emerald-300">
              <Sparkles className="h-4 w-4 text-emerald-400 animate-pulse" />
              <span className="font-bold text-[9px] tracking-wide uppercase font-mono">Pencatatan Semudah Kirim WhatsApp</span>
            </div>

            <h1 className="text-4xl sm:text-[54px] font-black tracking-tight text-white leading-[1.1]">
              Warung Sudah Ramai, Tapi <br />
              <span className="bg-gradient-to-r from-teal-400 via-emerald-400 to-yellow-350 bg-clip-text text-transparent">
                Kok Uangnya Gak Terasa?
              </span>
            </h1>

            <p className="text-sm sm:text-base text-slate-350 max-w-2xl leading-relaxed">
              Ketahui keuntungan bersih harian warung Anda secara visual setiap saat! Sederhanakan pembukuan lewat <strong>asisten chat bertenaga AI pintar</strong>, pantau rincian keuntungan, dan pelajari literasi bisnis mandiri tanpa rumus ribet Excel.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                onClick={() => router.push("/register")}
                className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-gradient-to-r from-emerald-600 to-teal-500 hover:opacity-[0.96] hover:scale-[1.02] active:scale-[0.99] transition-all text-white font-extrabold text-xs px-8 py-4 rounded-xl shadow-lg cursor-pointer"
              >
                <span>Mulai Coba Gratis</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              
              <button
                onClick={scrollToSection}
                className="w-full sm:w-auto flex items-center justify-center space-x-2 text-slate-300 bg-slate-900 border border-slate-800 font-bold text-xs px-7 py-4 rounded-xl transition-all cursor-pointer"
              >
                <span>Pelajari Cara Kerjanya</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div className="absolute inset-0 bg-teal-500/20 rounded-3xl filter blur-[35px] -z-10"></div>
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-3 max-w-md mx-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <div className="flex items-center space-x-2">
                  <span className="h-2 w-2 rounded-full bg-teal-400 animate-ping"></span>
                  <span className="text-[10px] font-mono uppercase text-slate-400">Simulasi WhatsApp Kasir</span>
                </div>
                <span className="text-[9px] text-teal-300 bg-teal-950 font-mono px-2 py-0.5 rounded border border-teal-900 font-bold">whatsapp gateway</span>
              </div>
              <div className="space-y-2.5 min-h-[90px] flex flex-col justify-end">
                <div className="bg-slate-950 p-3 rounded-2xl rounded-tr-none text-xs text-right text-white max-w-[85%] ml-auto border border-slate-850">
                  Laku untung jual beras 3 karung terkumpul 450 ribu pak!
                </div>
                <div className="bg-emerald-950/40 border border-emerald-500/35 p-3 rounded-2xl rounded-tl-none text-xs text-left text-teal-100 max-w-[85%] mr-auto shadow">
                  💵 Mantap pak! Pemasukan Rp 450.000 kategori penjualan berhasil dicatat kas. Naik +60% mendekati target laba harian Anda! 👍
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* MODULE 2: SOCIAL PROOF */}
        <section className="bg-slate-900/40 border-y border-slate-900 py-12 px-6">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 grid grid-cols-3 gap-4 text-center lg:text-left">
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-850">
                <span className="text-2xl font-black text-teal-400 block">12.800+</span>
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mt-1">SME Terdaftar</span>
              </div>
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-855">
                <span className="text-2xl font-black text-teal-400 block">Rp 5.2M+</span>
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mt-1">Capaian Untung</span>
              </div>
              <div className="bg-slate-950 p-4 rounded-2xl border border-slate-850">
                <span className="text-2xl font-black text-teal-400 block">99.1%</span>
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mt-1">Keamanan Lokal</span>
              </div>
            </div>

            <div className="lg:col-span-6 bg-slate-900 p-4 rounded-2xl border border-slate-800 flex items-start space-x-3.5 shadow">
              <div className="h-9 w-9 rounded-full bg-teal-950 flex items-center justify-center text-lg shadow shrink-0">👩‍🍳</div>
              <div className="text-xs">
                <p className="text-slate-350 italicleading-relaxed">
                  &quot;Semenjak pakai WargaFinance AI, kebocoran uang toko untuk beli pulsa paket pribadi terdeteksi tuntas. Bisnis dagang bakso saya makin rapi tanpa pusing matematika!&quot;
                </p>
                <span className="mt-1.5 block font-extrabold text-teal-400">- Bu Minah, Bakso Wonogiri Idaman (Semarang)</span>
              </div>
            </div>
          </div>
        </section>

        {/* MODULE 3: HOW IT WORKS */}
        <section id="tiga-langkah" className="py-20 px-6 max-w-7xl mx-auto space-y-12">
          <div className="text-center space-y-2">
            <span className="text-[9px] font-mono uppercase bg-teal-500/10 text-teal-300 border border-teal-500/20 px-3 py-1 rounded-full font-bold inline-block">3 Langkah Kilat</span>
            <h2 className="text-2xl sm:text-3.5xl font-black text-white tracking-tight">Bagaimana WargaFinance Membantu Toko Anda?</h2>
            <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto">Kami merampingkan proses pembukuan keuangan menjadi menyenangkan.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              
              <div className="flex items-start space-x-4 bg-slate-900/40 p-4.5 rounded-2xl border border-slate-850">
                <div className="h-9 w-9 bg-teal-500/10 border border-teal-500/30 text-teal-400 font-mono font-black text-sm flex items-center justify-center rounded-xl shrink-0">01</div>
                <div className="text-xs space-y-0.5">
                  <h4 className="font-extrabold text-white text-sm">Targetkan Keuntungan Harian Toko</h4>
                  <p className="text-slate-400 leading-relaxed">Masukkan batas untung bersih harian yang ingin dibawa pulang sebagai motivasi jualan.</p>
                </div>
              </div>

              <div className="flex items-start space-x-4 bg-slate-900/40 p-4.5 rounded-2xl border border-slate-850">
                <div className="h-9 w-9 bg-teal-500/10 border border-teal-500/30 text-teal-400 font-mono font-black text-sm flex items-center justify-center rounded-xl shrink-0">02</div>
                <div className="text-xs space-y-0.5">
                  <h4 className="font-extrabold text-white text-sm">Laporkan Pemasukan Lewat Chat Biasa</h4>
                  <p className="text-slate-400 leading-relaxed">Asisten AI otomatis memilah nominal kotor, kategori jurnal kas, dan memisahkan pengeluaran pribadi.</p>
                </div>
              </div>

              <div className="flex items-start space-x-4 bg-slate-900/40 p-4.5 rounded-2xl border border-slate-850">
                <div className="h-9 w-9 bg-teal-500/10 border border-teal-500/30 text-teal-400 font-mono font-black text-sm flex items-center justify-center rounded-xl shrink-0">03</div>
                <div className="text-xs space-y-0.5">
                  <h4 className="font-extrabold text-white text-sm">Tingkatkan Kelas Lewat Pojok Edukasi</h4>
                  <p className="text-slate-400 leading-relaxed">Ikuti kelas modul digital terpadu bersertifikat, selesaikan latihan, dan tingkatkan keuntungan.</p>
                </div>
              </div>

            </div>

            <div className="lg:col-span-6 bg-slate-950 border border-slate-850 rounded-3xl overflow-hidden shadow-2xl">
              <div className="bg-teal-650 px-4 py-3 border-b border-teal-700 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping"></span>
                  <span className="text-xs font-bold text-white">Interactive Preview (Autoplay)</span>
                </div>
              </div>
              <div className="p-4 h-[220px] bg-slate-900 flex flex-col justify-end space-y-3.5">
                <AnimatePresence>
                  {simMessages.map((msg, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div className={`rounded-2xl px-3.5 py-2.5 text-xs ${msg.sender === "user" ? "bg-teal-600 text-white rounded-tr-none" : "bg-slate-950 text-slate-300 border border-slate-800 rounded-tl-none shadow"}`}>
                        {msg.text}
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </section>

        {/* MODULE 4: DASHBOARD PREVIEW */}
        <section className="bg-slate-900/25 border-t border-slate-900 py-16 px-6">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <span className="text-[9px] text-teal-300 font-mono uppercase bg-teal-950 px-3 py-1 rounded border border-teal-900 font-bold">Kabin Kontrol</span>
              <h2 className="text-2xl sm:text-3.5xl font-black text-white tracking-tight">Kontrol Keuntungan Bersih Tanpa Tabel Pajak Rumit</h2>
              <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                Kami mendesain dasbor analitik visual sekringkas mungkin agar pelaku usaha bisa seketika mengintip rasio modal belanja bahan baku toko vs keuntungan bawa pulang harian.
              </p>
              <div className="space-y-2 pt-2 text-xs">
                <div className="flex items-center space-x-2"><Check className="h-4 w-4 text-teal-400" /><span className="text-slate-300 font-medium">Bagan perkembangan persentase keuntungan harian</span></div>
                <div className="flex items-center space-x-2"><Check className="h-4 w-4 text-teal-400" /><span className="text-slate-300 font-medium">Saring data log kas manual & pencatatan cepat</span></div>
                <div className="flex items-center space-x-2"><Check className="h-4 w-4 text-teal-400" /><span className="text-slate-300 font-medium">Analisis audit persentase modal belanja langsung</span></div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className="bg-slate-950 rounded-2xl border border-slate-800 p-5 space-y-4 shadow-2xl">
                <div className="flex justify-between items-center border-b border-slate-850 pb-2.5">
                  <div className="text-xs font-bold text-white">Pratinjau Dashboard Mitra</div>
                  <span className="text-[10px] text-teal-350 font-bold uppercase bg-teal-950 px-2 py-0.5 rounded border border-teal-900/60 font-mono">SEHAT</span>
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-850 text-xs">
                    <span className="text-[9px] uppercase tracking-wider font-extrabold text-slate-500 block">Total Omset</span>
                    <strong className="text-sm text-emerald-400">Rp 1.150.000</strong>
                  </div>
                  <div className="bg-slate-900 p-3 rounded-xl border border-slate-850 text-xs">
                    <span className="text-[9px] uppercase tracking-wider font-extrabold text-slate-500 block">Biaya Belanja</span>
                    <strong className="text-sm text-red-400">Rp 350.000</strong>
                  </div>
                </div>
                <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-850 space-y-1">
                  <div className="flex justify-between text-[10px] font-bold text-slate-400 font-mono">
                    <span>PROGRESS NET TARGET</span>
                    <span className="text-teal-400">80% TERCAPAI (Untung Rp 800rb / Rp 1jt)</span>
                  </div>
                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
                    <div className="bg-teal-500 h-full w-[80%]"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* MODULE 5: EDUCATION CURRICULUM */}
        <section className="py-20 px-6 max-w-7xl mx-auto space-y-12">
          <div className="text-center space-y-2">
            <span className="text-[9px] font-mono uppercase bg-indigo-950 text-indigo-300 border border-indigo-900 px-3.5 py-1 rounded-full font-bold inline-block">Sertifikasi UMKM</span>
            <h2 className="text-2xl sm:text-3.5xl font-black text-white tracking-tight">Kurikulum Bisnis & HPP Terbaik Tanpa Calo</h2>
            <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto">Semua modul asyik ini disiapkan 100% gratis selamanya untuk memandu literasi finansial mandiri.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="bg-slate-950 px-2 py-0.5 rounded text-amber-500 border border-slate-800 font-bold">🎯 Rumus HPP</span>
                  <span className="text-slate-500 font-mono">15 Menit Belajar</span>
                </div>
                <h4 className="font-bold text-white text-sm">Penetapan Harga Jual & HPP</h4>
                <p className="text-[11.5px] text-slate-455 leading-relaxed">Hindari kesalahan salah kalkulasi harga makanan per porsi. Kelola bahan mentah, plastik mika, & tabung gas.</p>
              </div>
              <button onClick={() => router.push("/register")} className="w-full py-2.5 bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 rounded-xl text-xs font-bold cursor-pointer">Belajar Gratis ➔</button>
            </div>

            <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="bg-slate-950 px-2 py-0.5 rounded text-indigo-400 border border-slate-800 font-bold">🎖️ Dasar Usaha</span>
                  <span className="text-slate-500 font-mono">10 Menit Belajar</span>
                </div>
                <h4 className="font-bold text-white text-sm">Literasi Keuangan Dasar UMKM</h4>
                <p className="text-[11.5px] text-slate-455 leading-relaxed">Panduan mematikan kebocoran fatal kas toko. Siasati pembagian gaji mutlak untuk pemilik tanpa merusak modal jualan.</p>
              </div>
              <button onClick={() => router.push("/register")} className="w-full py-2.5 bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 rounded-xl text-xs font-bold cursor-pointer">Belajar Gratis ➔</button>
            </div>

            <div className="bg-slate-900/60 border border-slate-850 rounded-2xl p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex justify-between items-center text-[10px]">
                  <span className="bg-slate-950 px-2 py-0.5 rounded text-teal-400 border border-slate-800 font-bold">📜 Legalitas NIB</span>
                  <span className="text-slate-500 font-mono">12 Menit Belajar</span>
                </div>
                <h4 className="font-bold text-white text-sm">Legalisasi Izin & Kredit Subsidi</h4>
                <p className="text-[11.5px] text-slate-455 leading-relaxed">Cara mendaftarkan NIB gratis dari HP via portal OSS pemerintah resmi untuk mendapatkan subsidi KUR.</p>
              </div>
              <button onClick={() => router.push("/register")} className="w-full py-2.5 bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 rounded-xl text-xs font-bold cursor-pointer">Belajar Gratis ➔</button>
            </div>
          </div>
        </section>

        {/* MODULE 6: TESTIMONIALS */}
        <section className="bg-slate-900/35 border-t border-slate-900 py-20 px-6">
          <div className="max-w-7xl mx-auto space-y-12">
            <div className="text-center space-y-2">
              <span className="text-[9px] text-teal-400 font-mono tracking-widest uppercase block bg-teal-950 px-3.5 py-1 rounded w-max mx-auto border border-teal-900">Kisah Sukses Lapangan</span>
              <h2 className="text-2xl sm:text-3.5xl font-black text-white tracking-tight">Ratusan Warung Berhasil Menghentikan Bocor Kas</h2>
              <p className="text-xs sm:text-sm text-slate-400 max-w-sm mx-auto">Bagaimana WargaFinance mereformasi cara pencatatan dagang ratusan UMKM Indonesia.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-950 p-5 rounded-2xl border border-slate-855 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="h-8 w-8 bg-slate-900 flex items-center justify-center text-sm rounded-full">🍲</div>
                    <div>
                      <h4 className="font-bold text-xs text-white">Pak Joko</h4>
                      <p className="text-[9px] text-slate-500">Mie Ayam Berkah</p>
                    </div>
                  </div>
                  <div className="flex space-x-0.5 text-yellow-500">
                    {[1, 2, 3, 4, 5].map((s) => <Star key={s} className="h-3 w-3 fill-yellow-600 border-0" />)}
                  </div>
                </div>
                <p className="text-xs text-slate-300 italic">
                  &quot;Dulu bon jajan anak sering saya bayar dari laci meja kasir warung. Untung ada chat AI WargaFinance ini, kuis HPP-nya juga bener-bener mantul didengar.&quot;
                </p>
              </div>

              <div className="bg-slate-950 p-5 rounded-2xl border border-slate-855 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="h-8 w-8 bg-slate-900 flex items-center justify-center text-sm rounded-full">🧺</div>
                    <div>
                      <h4 className="font-bold text-xs text-white">Siska Amelia</h4>
                      <p className="text-[9px] text-slate-500">Laundry Wangi Kilat</p>
                    </div>
                  </div>
                  <div className="flex space-x-0.5 text-yellow-500">
                    {[1, 2, 3, 4, 5].map((s) => <Star key={s} className="h-3 w-3 fill-yellow-600 border-0" />)}
                  </div>
                </div>
                <p className="text-xs text-slate-300 italic">
                  &quot;Lebihan deterjen harian akhirnya bisa dihitung rinci di kasir. Praktis banget pembukuan ini seperti ngobrol di grup WhatsApp warga mandiri.&quot;
                </p>
              </div>

              <div className="bg-slate-950 p-5 rounded-2xl border border-slate-855 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className="h-8 w-8 bg-slate-900 flex items-center justify-center text-sm rounded-full">🏪</div>
                    <div>
                      <h4 className="font-bold text-xs text-white">Ibu Sri Ani</h4>
                      <p className="text-[9px] text-slate-500">Toko Sembako Jaya</p>
                    </div>
                  </div>
                  <div className="flex space-x-0.5 text-yellow-500">
                    {[1, 2, 3, 4, 5].map((s) => <Star key={s} className="h-3 w-3 fill-yellow-600 border-0" />)}
                  </div>
                </div>
                <p className="text-xs text-slate-300 italic">
                  &quot;Anak saya menyarankan mendaftar NIB izin usaha OSS lewat panduan modul Pojok Edukasi ini. Syukurlah pengurusannya gratis tanpa bayar apa-apa!&quot;
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* MODULE 7: BUSINESS MODEL TRANSPARENCY */}
        <section className="py-20 px-6 max-w-4xl mx-auto space-y-10">
          <div className="text-center space-y-2">
            <span className="text-[9px] text-teal-400 uppercase border border-slate-800 px-3.5 py-1 rounded bg-slate-950 font-bold font-mono">Kejujuran Mutlak</span>
            <h2 className="text-2xl sm:text-3.5xl font-black text-white tracking-tight">Bagaimana Kami Membiayai WargaFinance?</h2>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto">
              Seluruh rekam chat dasar harian & Pojok Edukasi akan gratis selamanya. Kami menawarkan opsi opsional jika bisnis Anda meledak besar.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-slate-900/50 rounded-2xl p-5 border border-slate-850 space-y-3.5">
              <div className="pb-2 border-b border-slate-850">
                <h4 className="font-extrabold text-sm text-slate-200">Selamanya Rp 0</h4>
                <p className="text-[10px] text-teal-400 font-bold font-mono mt-0.5">Semua Fitur Utama Gratis</p>
              </div>
              <ul className="text-xs text-slate-450 space-y-2">
                <li className="flex items-center gap-2"><Check className="h-4 w-4 text-teal-500 shrink-0" /> Perekaman asisten AI chat tak terbatas</li>
                <li className="flex items-center gap-2"><Check className="h-4 w-4 text-teal-500 shrink-0" /> Dashboard bagan diagram rincian keuntungan</li>
                <li className="flex items-center gap-2"><Check className="h-4 w-4 text-teal-500 shrink-0" /> 100% Modul Pojok Edukasi gratis</li>
                <li className="flex items-center gap-2"><Check className="h-4 w-4 text-teal-500 shrink-0" /> Penyimpanan browser teraman</li>
              </ul>
            </div>

            <div className="bg-gradient-to-br from-teal-950/25 via-slate-900 to-indigo-950/20 rounded-2xl p-5 border border-teal-500/20 space-y-3.5">
              <div className="pb-2 border-b border-slate-850">
                <div className="flex justify-between items-center">
                  <h4 className="font-extrabold text-sm text-white">Kemakmuran Sultan</h4>
                  <span className="bg-teal-500/15 text-[8px] font-mono border border-teal-500/30 text-teal-400 px-2.5 py-0.5 rounded-full uppercase tracking-wider font-extrabold">OPSIONAL</span>
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5">Mulai IDR 19k / bulan untuk ekspor</p>
              </div>
              <ul className="text-xs text-slate-350 space-y-2">
                <li className="flex items-center gap-2"><Zap className="h-4 w-4 text-teal-400 shrink-0" /> Ekspor unduh instan Excel Pajak Daerah</li>
                <li className="flex items-center gap-2"><Zap className="h-4 w-4 text-teal-400 shrink-0" /> Konsolidasi multi-cabang warung</li>
                <li className="flex items-center gap-2"><Zap className="h-4 w-4 text-teal-400 shrink-0" /> Cetak nota struk printer thermal Bluetooth</li>
                <li className="flex items-center gap-2"><Zap className="h-4 w-4 text-teal-400 shrink-0" /> Akses model asisten super kencang</li>
              </ul>
            </div>
          </div>
        </section>

        {/* MODULE 8: FINAL CTA */}
        <section className="bg-radial from-slate-900 via-slate-950 to-slate-950 border-t border-slate-900 py-24 px-6 text-center space-y-6">
          <div className="max-w-2xl mx-auto space-y-2 sticky">
            <h2 className="text-3xl sm:text-4.5xl font-black text-white tracking-tight">Berapa Target Laba Warung Anda Hari Ini?</h2>
            <p className="text-xs sm:text-sm text-slate-400">
              Bergabunglah bersama belasan ribu pebisnis warung makan Nusantara untuk menghentikan modal boncos harian gratis dipandu asisten AI bersahabat!
            </p>
          </div>

          <div className="max-w-xs mx-auto pt-2 space-y-2">
            <button
              onClick={() => router.push("/register")}
              className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:opacity-95 text-slate-950 font-black text-xs py-4 rounded-xl shadow-xl transition-all cursor-pointer"
            >
              Daftar Buku Kas Toko Sekarang 🚀
            </button>
            <p className="text-[10px] text-slate-550 font-mono tracking-wider">Tanpa kartu kredit • Pembuatan akun gratis • Mulai 15 Detik</p>
          </div>
        </section>

        <footer className="mt-auto py-8 text-center text-[10px] text-slate-700 border-t border-slate-900 bg-slate-950">
          <p>© 2026 WargaFinance AI. Pembukuan & Edukasi Finansial Terakreditasi Mandiri Nusantara.</p>
        </footer>
      </div>
    );
  }

  // --- CASE 2: USER IS SECURELY LOGGED IN -> Show full-fledged analytical tabs workspace ---
  return (
    <div className="h-screen w-screen flex flex-col bg-slate-950 text-slate-100 font-sans overflow-hidden">
      
      {/* Top Professional Navigation header panel */}
      <header className="h-16 shrink-0 bg-slate-900 border-b border-slate-800/80 px-4 sm:px-6 flex items-center justify-between shadow-lg relative z-20">
        <div className="flex items-center space-x-2.5">
          <div className="h-8.5 w-8.5 rounded-lg bg-gradient-to-tr from-emerald-650 to-teal-500 font-bold text-white flex items-center justify-center text-sm shadow">
            <Building2 className="h-4.5 w-4.5" />
          </div>
          <div>
            <h1 className="text-sm font-black text-white leading-none tracking-tight">
              WargaFinance <span className="text-teal-400">AI</span>
            </h1>
            <span className="text-[8px] uppercase font-mono tracking-widest text-slate-500">Workspace Toko Aktif</span>
          </div>
        </div>

        {/* Desktop inline target indicators */}
        <div className="hidden md:flex items-center space-x-4 text-xs font-semibold text-slate-400 font-mono">
          <span>Target Keuntungan Harian: <strong className="text-teal-300">Rp {targetLaba.toLocaleString("id-ID")}</strong></span>
          <span className="w-1.5 h-1.5 bg-slate-850 rounded-full"></span>
          <span>Catatan: <strong className="text-emerald-400">{transactions.length} Rekor</strong></span>
        </div>

        {/* LOGOUT SESSION ACTION */}
        <button
          onClick={() => {
            // No double confirmation alert. Action triggers immediately to keep loading transitions perfect.
            logoutUser();
          }}
          title="Keluar Sesi Toko"
          className="flex items-center justify-center space-x-1.5 text-[11px] font-bold text-slate-400 hover:text-red-400 bg-slate-950 border border-slate-850 hover:bg-slate-900 px-3.5 py-2.5 rounded-xl transition-all cursor-pointer shadow-sm"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Tutup Toko</span>
        </button>
      </header>

      {/* CORE NAVIGATION TABS RAIL (FOR HIGHER ACCESSIBILITY) */}
      <nav className="h-12 border-b border-slate-800 bg-slate-950 px-4 flex items-center justify-start gap-1 relative z-10 shrink-0">
        <button
          onClick={() => setActiveTab("chat")}
          className={`px-4 h-full flex items-center space-x-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === "chat" 
              ? "border-emerald-500 text-white bg-slate-900/40" 
              : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/10"
          }`}
        >
          <MessageCircle className="h-4 w-4" />
          <span>Obrolan Asisten AI</span>
        </button>

        <button
          onClick={() => setActiveTab("dashboard")}
          className={`px-4 h-full flex items-center space-x-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === "dashboard" 
              ? "border-emerald-500 text-white bg-slate-900/40" 
              : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/10"
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          <span>Analitik Holistik</span>
        </button>

        <button
          onClick={() => setActiveTab("education")}
          className={`px-4 h-full flex items-center space-x-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === "education" 
              ? "border-emerald-500 text-white bg-slate-900/40" 
              : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/10"
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>Pojok Edukasi</span>
        </button>
      </nav>

      {/* RENDER ACTIVE SCREEN */}
      <div className="flex-1 overflow-hidden">
        {activeTab === "chat" && <ChatInterface />}
        {activeTab === "dashboard" && <DashboardUI />}
        {activeTab === "education" && <EducationList />}
      </div>

    </div>
  );
}
