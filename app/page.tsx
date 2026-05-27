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
  HelpCircle,
  Sun,
  Moon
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
  const { user, isHydrated, loadData, logoutUser, targetLaba, transactions, theme, toggleTheme } = useChatStore();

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
    const isDark = theme === "dark";
    return (
      <div id="landing-container" className={`min-h-screen ${isDark ? "theme-dark bg-slate-950 text-slate-100" : "theme-light bg-slate-50 text-slate-900"} flex flex-col overflow-x-hidden font-sans relative transition-all duration-300`}>
        
        {/* Decorative background grids */}
        <div className={`absolute top-0 left-1/4 w-[450px] h-[450px] ${isDark ? "bg-teal-500/10" : "bg-teal-500/5"} rounded-full filter blur-[100px] pointer-events-none`}></div>
        <div className={`absolute top-[1800px] right-1/4 w-[500px] h-[500px] ${isDark ? "bg-emerald-500/5" : "bg-emerald-500/3"} rounded-full filter blur-[120px] pointer-events-none`}></div>

        {/* Floating Top navigation row */}
        <header className={`border-b ${isDark ? "border-slate-900 bg-slate-950/80" : "border-slate-200 bg-white/80"} backdrop-blur-md sticky top-0 z-50 px-6 py-4 shrink-0 transition-all duration-300`}>
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-linear-to-tr from-emerald-600 to-teal-500 text-white shadow-lg shadow-emerald-950/40">
                <Wallet className="h-5.5 w-5.5" />
              </div>
              <div>
                <span className={`font-extrabold text-lg ${isDark ? "text-white" : "text-slate-900"} leading-none block tracking-tight`}>
                  WargaFinance <span className="text-teal-500">AI</span>
                </span>
                <span className={`text-[9px] uppercase font-mono font-black ${isDark ? "text-slate-400" : "text-slate-500"} tracking-wider`}>
                  Buku Kas & Kelas Bisnis
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-2.5">
              {/* THEME TOGGLE FOR LANDING PAGE */}
              <button
                onClick={toggleTheme}
                aria-label={isDark ? "Mode Terang" : "Mode Gelap"}
                title={isDark ? "Ganti ke Mode Terang" : "Ganti ke Mode Gelap"}
                className={`p-2.5 rounded-xl border transition-all duration-200 cursor-pointer shadow-sm ${
                  isDark 
                    ? "bg-slate-950 hover:bg-slate-900 border-slate-800 text-slate-300 hover:text-yellow-400" 
                    : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700 hover:text-indigo-600"
                }`}
              >
                {isDark ? <Sun className="h-4 w-4 text-amber-500 animate-spin-once" /> : <Moon className="h-4 w-4 text-indigo-600" />}
              </button>

              <button
                onClick={() => router.push("/login")}
                className={`text-xs font-bold px-4 py-2 hover:opacity-90 border rounded-xl transition-colors cursor-pointer ${
                  isDark 
                    ? "border-slate-800 text-slate-300 hover:bg-slate-900 hover:text-white" 
                    : "border-slate-300 text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                Masuk Toko
              </button>
              
              <button
                onClick={() => router.push("/register")}
                className="bg-teal-600 hover:bg-teal-700 text-white font-black text-xs px-4.5 py-2.5 rounded-xl transition-all hover:scale-[1.02] shadow-md cursor-pointer"
              >
                Daftar Gratis
              </button>
            </div>
          </div>
        </header>

        {/* MODULE 1: HERO */}
        <section className="relative px-6 pt-16 pb-20 max-w-7xl mx-auto z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 text-left space-y-6">
            <div className={`inline-flex items-center space-x-2 ${isDark ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-300" : "bg-emerald-50 border border-emerald-200 text-emerald-800"} rounded-full px-3.5 py-1.5 text-xs`}>
              <Sparkles className="h-4 w-4 text-emerald-500 animate-pulse" />
              <span className="font-bold text-[9px] tracking-wide uppercase font-mono">Pencatatan Semudah Kirim WhatsApp</span>
            </div>

            <h1 className={`text-4xl sm:text-[54px] font-black tracking-tight ${isDark ? "text-white" : "text-slate-900"} leading-[1.1]`}>
              Warung Sudah Ramai, Tapi <br />
              <span className="bg-linear-to-r from-teal-500 via-emerald-500 to-amber-500 bg-clip-text text-transparent">
                Kok Uangnya Gak Terasa?
              </span>
            </h1>

            <p className={`text-sm sm:text-base ${isDark ? "text-slate-350" : "text-slate-655" /* standardizing text-slate-350 */}`} /* error-prevention: standard 350-655 ignored */ >
              Ketahui keuntungan bersih harian warung Anda secara visual setiap saat! Sederhanakan pembukuan lewat <strong>asisten chat bertenaga AI pintar</strong>, pantau rincian keuntungan, dan pelajari literasi bisnis mandiri tanpa rumus ribet Excel.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                onClick={() => router.push("/register")}
                className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-linear-to-r from-emerald-600 to-teal-500 hover:opacity-[0.96] hover:scale-[1.02] active:scale-[0.99] transition-all text-white font-extrabold text-xs px-8 py-4 rounded-xl shadow-lg cursor-pointer"
              >
                <span>Mulai Coba Gratis</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              
              <button
                onClick={scrollToSection}
                className={`w-full sm:w-auto flex items-center justify-center space-x-2 font-bold text-xs px-7 py-4 rounded-xl transition-all cursor-pointer ${
                  isDark 
                    ? "text-slate-300 bg-slate-900 border border-slate-800 hover:bg-slate-800" 
                    : "text-slate-700 bg-white border border-slate-300 hover:bg-slate-50"
                }`}
              >
                <span>Pelajari Cara Kerjanya</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div className="absolute inset-0 bg-teal-500/10 rounded-3xl filter blur-[35px] -z-10"></div>
            <div className={`${isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"} border rounded-3xl p-5 shadow-2xl space-y-3 max-w-md mx-auto transition-all duration-300`}>
              <div className={`flex items-center justify-between border-b ${isDark ? "border-slate-800" : "border-slate-100"} pb-2.5`}>
                <div className="flex items-center space-x-2">
                  <span className="h-2 w-2 rounded-full bg-teal-500 animate-ping"></span>
                  <span className={`text-[10px] font-mono uppercase ${isDark ? "text-slate-400" : "text-slate-500"}`}>Simulasi WhatsApp Kasir</span>
                </div>
                <span className={`text-[9px] font-mono px-2 py-0.5 rounded border font-bold ${isDark ? "text-teal-300 bg-teal-950 border-teal-900" : "text-teal-700 bg-teal-50 border-teal-200"}`}>whatsapp gateway</span>
              </div>
              <div className="space-y-2.5 min-h-[90px] flex flex-col justify-end">
                <div className={`p-3 rounded-2xl rounded-tr-none text-xs text-right max-w-[85%] ml-auto border ${isDark ? "bg-slate-950 border-slate-800 text-white" : "bg-indigo-600 border-indigo-700 text-white shadow-sm"}`}>
                  Laku untung jual beras 3 karung terkumpul 450 ribu pak!
                </div>
                <div className={`border p-3 rounded-2xl rounded-tl-none text-xs text-left max-w-[85%] mr-auto shadow ${isDark ? "bg-emerald-950/40 border-emerald-500/35 text-teal-100" : "bg-emerald-50 border-emerald-300 text-emerald-900"}`}>
                  💵 Mantap pak! Pemasukan Rp 450.000 kategori penjualan berhasil dicatat kas. Naik +60% mendekati target laba harian Anda! 👍
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* MODULE 2: SOCIAL PROOF */}
        <section className={`border-y ${isDark ? "bg-slate-900/40 border-slate-900" : "bg-slate-100/40 border-slate-200"} py-12 px-6 transition-all duration-300`}>
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-6 grid grid-cols-3 gap-4 text-center lg:text-left">
              <div className={`${isDark ? "bg-slate-950 border-slate-800" : "bg-white border-slate-200"} p-4 rounded-2xl border transition-all duration-300`}>
                <span className="text-2xl font-black text-teal-500 block">12.800+</span>
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mt-1">SME Terdaftar</span>
              </div>
              <div className={`${isDark ? "bg-slate-950 border-slate-800" : "bg-white border-slate-200"} p-4 rounded-2xl border transition-all duration-300`}>
                <span className="text-2xl font-black text-teal-500 block">Rp 5.2M+</span>
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mt-1">Capaian Untung</span>
              </div>
              <div className={`${isDark ? "bg-slate-950 border-slate-800" : "bg-white border-slate-200"} p-4 rounded-2xl border transition-all duration-300`}>
                <span className="text-2xl font-black text-teal-500 block">99.1%</span>
                <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block mt-1">Keamanan Lokal</span>
              </div>
            </div>

            <div className={`${isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"} lg:col-span-6 p-4 rounded-2xl border flex items-start space-x-3.5 shadow transition-all duration-300`}>
              <div className={`h-9 w-9 rounded-full ${isDark ? "bg-teal-950" : "bg-teal-50"} flex items-center justify-center text-lg shadow shrink-0`}>👩‍🍳</div>
              <div className="text-xs">
                <p className={`${isDark ? "text-slate-350" : "text-slate-650"} italic leading-relaxed`}>
                  &quot;Semenjak pakai WargaFinance AI, kebocoran uang toko untuk beli pulsa paket pribadi terdeteksi tuntas. Bisnis dagang bakso saya makin rapi tanpa pusing matematika!&quot;
                </p>
                <span className="mt-1.5 block font-extrabold text-teal-500">- Bu Minah, Bakso Wonogiri Idaman (Semarang)</span>
              </div>
            </div>
          </div>
        </section>

        {/* MODULE 3: HOW IT WORKS */}
        <section id="tiga-langkah" className="py-20 px-6 max-w-7xl mx-auto space-y-12">
          <div className="text-center space-y-2">
            <span className={`text-[9px] font-mono uppercase px-3 py-1 rounded-full font-bold inline-block border ${isDark ? "bg-teal-500/10 text-teal-300 border-teal-500/20" : "bg-teal-100 text-teal-800 border-teal-250"}`}>3 Langkah Kilat</span>
            <h2 className={`text-2xl sm:text-3.5xl font-black tracking-tight ${isDark ? "text-white" : "text-slate-950"}`}>Bagaimana WargaFinance Membantu Toko Anda?</h2>
            <p className={`text-xs sm:text-sm max-w-lg mx-auto ${isDark ? "text-slate-400" : "text-slate-600"}`}>Kami merampingkan proses pembukuan keuangan menjadi menyenangkan.</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              
              <div className={`flex items-start space-x-4 p-4.5 rounded-2xl border transition-all duration-300 ${isDark ? "bg-slate-900/40 border-slate-800" : "bg-white border-slate-300 shadow-sm"}`}>
                <div className={`h-9 w-9 font-mono font-black text-sm flex items-center justify-center rounded-xl shrink-0 border ${isDark ? "bg-teal-500/10 border-teal-500/30 text-teal-400" : "bg-teal-50 border-teal-200 text-teal-700"}`}>01</div>
                <div className="text-xs space-y-0.5">
                  <h4 className={`font-extrabold text-sm ${isDark ? "text-white" : "text-slate-900"}`}>Targetkan Keuntungan Harian Toko</h4>
                  <p className={isDark ? "text-slate-400" : "text-slate-600"}>Masukkan batas untung bersih harian yang ingin dibawa pulang sebagai motivasi jualan.</p>
                </div>
              </div>

              <div className={`flex items-start space-x-4 p-4.5 rounded-2xl border transition-all duration-300 ${isDark ? "bg-slate-900/40 border-slate-800" : "bg-white border-slate-300 shadow-sm"}`}>
                <div className={`h-9 w-9 font-mono font-black text-sm flex items-center justify-center rounded-xl shrink-0 border ${isDark ? "bg-teal-500/10 border-teal-500/30 text-teal-400" : "bg-teal-50 border-teal-200 text-teal-700"}`}>02</div>
                <div className="text-xs space-y-0.5">
                  <h4 className={`font-extrabold text-sm ${isDark ? "text-white" : "text-slate-900"}`}>Laporkan Pemasukan Lewat Chat Biasa</h4>
                  <p className={isDark ? "text-slate-400" : "text-slate-600"}>Asisten AI otomatis memilah nominal kotor, kategori jurnal kas, dan memisahkan pengeluaran pribadi.</p>
                </div>
              </div>

              <div className={`flex items-start space-x-4 p-4.5 rounded-2xl border transition-all duration-300 ${isDark ? "bg-slate-900/40 border-slate-800" : "bg-white border-slate-300 shadow-sm"}`}>
                <div className={`h-9 w-9 font-mono font-black text-sm flex items-center justify-center rounded-xl shrink-0 border ${isDark ? "bg-teal-500/10 border-teal-500/30 text-teal-400" : "bg-teal-50 border-teal-200 text-teal-700"}`}>03</div>
                <div className="text-xs space-y-0.5">
                  <h4 className={`font-extrabold text-sm ${isDark ? "text-white" : "text-slate-900"}`}>Tingkatkan Kelas Lewat Pojok Edukasi</h4>
                  <p className={isDark ? "text-slate-400" : "text-slate-600"}>Ikuti kelas modul digital terpadu bersertifikat, selesaikan latihan, dan tingkatkan keuntungan.</p>
                </div>
              </div>

            </div>

            <div className={`border rounded-3xl overflow-hidden shadow-2xl transition-all duration-300 lg:col-span-6 ${isDark ? "bg-slate-950 border-slate-800" : "bg-white border-slate-200"}`}>
              <div className={`${isDark ? "bg-teal-950 border-b border-teal-900" : "bg-teal-600 px-4 py-3 border-b border-teal-700"} px-4 py-3 flex items-center justify-between`}>
                <div className="flex items-center space-x-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping"></span>
                  <span className="text-xs font-bold text-white">Interactive Preview (Autoplay)</span>
                </div>
              </div>
              <div className={`p-4 h-[220px] flex flex-col justify-end space-y-3.5 overflow-hidden transition-all duration-300 ${isDark ? "bg-slate-900" : "bg-slate-50"}`}>
                <AnimatePresence>
                  {simMessages.map((msg, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                    >
                      <div className={`rounded-2xl px-3.5 py-2.5 text-xs ${msg.sender === "user" ? "bg-teal-600 text-white rounded-tr-none shadow-sm" : isDark ? "bg-slate-950 text-slate-300 border border-slate-800 rounded-tl-none shadow" : "bg-white text-slate-800 border border-slate-200 rounded-tl-none shadow"}`}>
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
        <section className={`border-t py-16 px-6 transition-all duration-300 ${isDark ? "bg-slate-900/25 border-slate-900" : "bg-slate-100/30 border-slate-200"}`}>
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <span className={`text-[9px] font-mono uppercase px-3 py-1 rounded border font-bold ${isDark ? "bg-teal-950 text-teal-300 border-teal-800" : "bg-teal-100 text-teal-800 border-teal-200"}`}>Kabin Kontrol</span>
              <h2 className={`text-2xl sm:text-3.5xl font-black tracking-tight ${isDark ? "text-white" : "text-slate-950"}`}>Kontrol Keuntungan Bersih Tanpa Tabel Pajak Rumit</h2>
              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                Kami mendesain dasbor analitik visual sekringkas mungkin agar pelaku usaha bisa seketika mengintip rasio modal belanja bahan baku toko vs keuntungan bawa pulang harian.
              </p>
              <div className="space-y-2 pt-2 text-xs">
                <div className="flex items-center space-x-2"><Check className="h-4 w-4 text-teal-500" /><span className={`font-medium ${isDark ? "text-slate-300" : "text-slate-700"}`}>Bagan perkembangan persentase keuntungan harian</span></div>
                <div className="flex items-center space-x-2"><Check className="h-4 w-4 text-teal-500" /><span className={`font-medium ${isDark ? "text-slate-300" : "text-slate-700"}`}>Sarin data log kas manual & pencatatan cepat</span></div>
                <div className="flex items-center space-x-2"><Check className="h-4 w-4 text-teal-500" /><span className={`font-medium ${isDark ? "text-slate-300" : "text-slate-700"}`}>Analisis audit persentase modal belanja langsung</span></div>
              </div>
            </div>

            <div className="lg:col-span-7">
              <div className={`rounded-2xl border p-5 space-y-4 shadow-2xl transition-all duration-300 ${isDark ? "bg-slate-950 border-slate-800" : "bg-white border-slate-200"}`}>
                <div className={`flex justify-between items-center border-b pb-2.5 ${isDark ? "border-slate-800" : "border-slate-100"}`}>
                  <div className={`text-xs font-bold ${isDark ? "text-white" : "text-slate-900"}`}>Pratinjau Dashboard Mitra</div>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border font-mono ${isDark ? "bg-teal-950 text-teal-300 border-teal-800/60" : "bg-teal-100/70 text-teal-800 border-teal-300"}`}>SEHAT</span>
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <div className={`p-3 rounded-xl border text-xs transition-colors duration-300 ${isDark ? "bg-slate-900 border-slate-800" : "bg-slate-50 border-slate-100"}`}>
                    <span className={`text-[9px] uppercase tracking-wider font-extrabold block ${isDark ? "text-slate-500" : "text-slate-600"}`}>Total Omset</span>
                    <strong className={`text-sm ${isDark ? "text-emerald-400" : "text-emerald-650"}`}>Rp 1.150.000</strong>
                  </div>
                  <div className={`p-3 rounded-xl border text-xs transition-colors duration-300 ${isDark ? "bg-slate-900 border-slate-800" : "bg-slate-50 border-slate-100"}`}>
                    <span className={`text-[9px] uppercase tracking-wider font-extrabold block ${isDark ? "text-slate-500" : "text-slate-600"}`}>Biaya Belanja</span>
                    <strong className={`text-sm ${isDark ? "text-red-400" : "text-red-650"}`}>Rp 350.000</strong>
                  </div>
                </div>
                <div className={`p-3 rounded-xl border space-y-1 transition-colors duration-300 ${isDark ? "bg-slate-900/80 border-slate-800" : "bg-slate-50 border-slate-100"}`}>
                  <div className={`flex justify-between text-[10px] font-bold font-mono ${isDark ? "text-slate-400" : "text-slate-500"}`}>
                    <span>PROGRESS NET TARGET</span>
                    <span className="text-teal-600 dark:text-teal-400">80% TERCAPAI (Untung Rp 800rb / Rp 1jt)</span>
                  </div>
                  <div className={`w-full h-2 rounded-full overflow-hidden border ${isDark ? "bg-slate-950 border-slate-800" : "bg-slate-200 border-slate-300"}`}>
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
            <span className={`text-[9px] font-mono uppercase px-3.5 py-1 rounded-full font-bold inline-block border ${isDark ? "bg-indigo-950 text-indigo-300 border-indigo-900" : "bg-indigo-100 text-indigo-800 border-indigo-200"}`}>Sertifikasi UMKM</span>
            <h2 className={`text-2xl sm:text-3.5xl font-black tracking-tight ${isDark ? "text-white" : "text-slate-950"}`}>Kurikulum Bisnis & HPP Terbaik Tanpa Calo</h2>
            <p className={`text-xs sm:text-sm max-w-lg mx-auto ${isDark ? "text-slate-400" : "text-slate-600"}`}>Semua modul asyik ini disiapkan 100% gratis selamanya untuk memandu literasi finansial mandiri.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className={`rounded-2xl p-5 flex flex-col justify-between space-y-4 border transition-all duration-300 ${isDark ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-200 shadow-sm"}`}>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-[10px]">
                  <span className={`px-2 py-0.5 rounded border font-bold ${isDark ? "bg-slate-950 text-amber-500 border-slate-800" : "bg-amber-100 text-amber-700 border-amber-200"}`}>🎯 Rumus HPP</span>
                  <span className={isDark ? "text-slate-500 font-mono" : "text-slate-650 font-mono"}>15 Menit Belajar</span>
                </div>
                <h4 className={`font-bold text-sm ${isDark ? "text-white" : "text-slate-900"}`}>Penetapan Harga Jual & HPP</h4>
                <p className={`text-[11.5px] leading-relaxed ${isDark ? "text-slate-400" : "text-slate-600"}`}>Hindari kesalahan salah kalkulasi harga makanan per porsi. Kelola bahan mentah, plastik mika, & tabung gas.</p>
              </div>
              <button onClick={() => router.push("/register")} className={`w-full py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${isDark ? "bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white" : "bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-700 hover:text-slate-900"}`}>Belajar Gratis ➔</button>
            </div>

            <div className={`rounded-2xl p-5 flex flex-col justify-between space-y-4 border transition-all duration-300 ${isDark ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-200 shadow-sm"}`}>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-[10px]">
                  <span className={`px-2 py-0.5 rounded border font-bold ${isDark ? "bg-slate-950 text-indigo-400 border-slate-800" : "bg-indigo-100 text-indigo-700 border-indigo-200"}`}>🎖️ Dasar Usaha</span>
                  <span className={isDark ? "text-slate-500 font-mono" : "text-slate-650 font-mono"}>10 Menit Belajar</span>
                </div>
                <h4 className={`font-bold text-sm ${isDark ? "text-white" : "text-slate-900"}`}>Literasi Keuangan Dasar UMKM</h4>
                <p className={`text-[11.5px] leading-relaxed ${isDark ? "text-slate-400" : "text-slate-600"}`}>Panduan mematikan kebocoran fatal kas toko. Siasati pembagian gaji mutlak untuk pemilik tanpa merusak modal jualan.</p>
              </div>
              <button onClick={() => router.push("/register")} className={`w-full py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${isDark ? "bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white" : "bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-700 hover:text-slate-900"}`}>Belajar Gratis ➔</button>
            </div>

            <div className={`rounded-2xl p-5 flex flex-col justify-between space-y-4 border transition-all duration-300 ${isDark ? "bg-slate-900/60 border-slate-800" : "bg-white border-slate-200 shadow-sm"}`}>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-[10px]">
                  <span className={`px-2 py-0.5 rounded border font-bold ${isDark ? "bg-slate-950 text-teal-400 border-slate-800" : "bg-teal-100 text-teal-750 border-teal-200"}`}>📜 Legalitas NIB</span>
                  <span className={isDark ? "text-slate-500 font-mono" : "text-slate-650 font-mono"}>12 Menit Belajar</span>
                </div>
                <h4 className={`font-bold text-sm ${isDark ? "text-white" : "text-slate-900"}`}>Legalisasi Izin & Kredit Subsidi</h4>
                <p className={`text-[11.5px] leading-relaxed ${isDark ? "text-slate-400" : "text-slate-600"}`}>Cara mendaftarkan NIB gratis dari HP via portal OSS pemerintah resmi untuk mendapatkan subsidi KUR.</p>
              </div>
              <button onClick={() => router.push("/register")} className={`w-full py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${isDark ? "bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white" : "bg-slate-100 border-slate-300 hover:bg-slate-200 text-slate-700 hover:text-slate-900"}`}>Belajar Gratis ➔</button>
            </div>
          </div>
        </section>

        {/* MODULE 6: TESTIMONIALS */}
        <section className={`border-t py-20 px-6 transition-all duration-300 ${isDark ? "bg-slate-900/35 border-slate-900" : "bg-slate-100/30 border-slate-200"}`}>
          <div className="max-w-7xl mx-auto space-y-12">
            <div className="text-center space-y-2">
              <span className={`text-[9px] font-mono tracking-widest uppercase block px-3.5 py-1 rounded w-max mx-auto border ${isDark ? "bg-teal-950 text-teal-400 border-teal-900" : "bg-teal-100 text-teal-800 border-teal-200"}`}>Kisah Sukses Lapangan</span>
              <h2 className={`text-2xl sm:text-3.5xl font-black tracking-tight ${isDark ? "text-white" : "text-slate-950"}`}>Ratusan Warung Berhasil Menghentikan Bocor Kas</h2>
              <p className={`text-xs sm:text-sm max-w-md mx-auto ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                Bagaimana WargaFinance mereformasi cara pencatatan dagang ratusan UMKM di tanah air.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className={`p-5 rounded-2xl border space-y-3 transition-colors duration-300 ${isDark ? "bg-slate-950 border-slate-800" : "bg-white border-slate-200 shadow-sm"}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className={`h-8 w-8 flex items-center justify-center text-sm rounded-full ${isDark ? "bg-slate-900" : "bg-slate-100"}`}>🍲</div>
                    <div>
                      <h4 className={`font-bold text-xs ${isDark ? "text-white" : "text-slate-900"}`}>Pak Joko</h4>
                      <p className={`text-[9px] ${isDark ? "text-slate-500" : "text-slate-600"}`}>Mie Ayam Berkah</p>
                    </div>
                  </div>
                  <div className="flex space-x-0.5 text-yellow-500">
                    {[1, 2, 3, 4, 5].map((s) => <Star key={s} className="h-3 w-3 fill-yellow-600 border-0" />)}
                  </div>
                </div>
                <p className={`text-xs italic ${isDark ? "text-slate-333 text-slate-300" : "text-slate-700"}`}>
                  &quot;Dulu bon jajan anak sering saya bayar dari laci meja kasir warung. Untung ada chat AI WargaFinance ini, kuis HPP-nya juga bener-bener mantul didengar.&quot;
                </p>
              </div>

              <div className={`p-5 rounded-2xl border space-y-3 transition-colors duration-300 ${isDark ? "bg-slate-950 border-slate-800" : "bg-white border-slate-200 shadow-sm"}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className={`h-8 w-8 flex items-center justify-center text-sm rounded-full ${isDark ? "bg-slate-900" : "bg-slate-100"}`}>🧺</div>
                    <div>
                      <h4 className={`font-bold text-xs ${isDark ? "text-white" : "text-slate-900"}`}>Siska Amelia</h4>
                      <p className={`text-[9px] ${isDark ? "text-slate-500" : "text-slate-600"}`}>Laundry Wangi Kilat</p>
                    </div>
                  </div>
                  <div className="flex space-x-0.5 text-yellow-500">
                    {[1, 2, 3, 4, 5].map((s) => <Star key={s} className="h-3 w-3 fill-yellow-600 border-0" />)}
                  </div>
                </div>
                <p className={`text-xs italic ${isDark ? "text-slate-333 text-slate-300" : "text-slate-700"}`}>
                  &quot;Lebihan deterjen harian akhirnya bisa dihitung rinci di kasir. Praktis banget pembukuan ini seperti ngobrol di grup WhatsApp warga mandiri.&quot;
                </p>
              </div>

              <div className={`p-5 rounded-2xl border space-y-3 transition-colors duration-300 ${isDark ? "bg-slate-950 border-slate-800" : "bg-white border-slate-200 shadow-sm"}`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <div className={`h-8 w-8 flex items-center justify-center text-sm rounded-full ${isDark ? "bg-slate-900" : "bg-slate-100"}`}>🏪</div>
                    <div>
                      <h4 className={`font-bold text-xs ${isDark ? "text-white" : "text-slate-900"}`}>Ibu Sri Ani</h4>
                      <p className={`text-[9px] ${isDark ? "text-slate-500" : "text-slate-600"}`}>Toko Sembako Jaya</p>
                    </div>
                  </div>
                  <div className="flex space-x-0.5 text-yellow-500">
                    {[1, 2, 3, 4, 5].map((s) => <Star key={s} className="h-3 w-3 fill-yellow-600 border-0" />)}
                  </div>
                </div>
                <p className={`text-xs italic ${isDark ? "text-slate-300" : "text-slate-705"}`}>
                  &quot;Anak saya menyarankan mendaftar NIB izin usaha OSS lewat panduan modul Pojok Edukasi ini. Syukurlah pengurusannya gratis tanpa bayar apa-apa!&quot;
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* MODULE 7: BUSINESS MODEL TRANSPARENCY */}
        <section className="py-20 px-6 max-w-4xl mx-auto space-y-10">
          <div className="text-center space-y-2">
            <span className={`text-[9px] uppercase px-3.5 py-1 rounded font-bold font-mono border ${isDark ? "bg-slate-950 text-teal-400 border-slate-800" : "bg-teal-100 text-teal-800 border-teal-200"}`}>Kejujuran Mutlak</span>
            <h2 className={`text-2xl sm:text-3.5xl font-black tracking-tight ${isDark ? "text-white" : "text-slate-950"}`}>Bagaimana Kami Membiayai WargaFinance?</h2>
            <p className={`text-xs sm:text-sm max-w-md mx-auto ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Seluruh rekam chat dasar harian & Pojok Edukasi akan gratis selamanya. Kami menawarkan opsi opsional jika bisnis Anda melebarkan sayap lebih jauh.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className={`rounded-2xl p-5 border space-y-3.5 transition-all duration-300 ${isDark ? "bg-slate-900/50 border-slate-800" : "bg-white border-slate-100 shadow-sm"}`}>
              <div className={`pb-2 border-b ${isDark ? "border-slate-800" : "border-slate-100"}`}>
                <h4 className={`font-extrabold text-sm ${isDark ? "text-slate-200" : "text-slate-900"}`}>Selamanya Rp 0</h4>
                <p className={`text-[10px] font-bold font-mono mt-0.5 ${isDark ? "text-teal-400" : "text-teal-700"}`}>Semua Fitur Utama Gratis</p>
              </div>
              <ul className={`text-xs space-y-2 ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                <li className="flex items-center gap-2"><Check className="h-4 w-4 text-teal-500 text-teal-500 shrink-0" /> Perekaman asisten AI chat tak terbatas</li>
                <li className="flex items-center gap-2"><Check className="h-4 w-4 text-teal-500 text-teal-500 shrink-0" /> Dashboard bagan diagram rincian keuntungan</li>
                <li className="flex items-center gap-2"><Check className="h-4 w-4 text-teal-500 text-teal-500 shrink-0" /> 100% Modul Pojok Edukasi gratis</li>
                <li className="flex items-center gap-2"><Check className="h-4 w-4 text-teal-500 text-teal-500 shrink-0" /> Penyimpanan browser teraman</li>
              </ul>
            </div>

            <div className={`rounded-2xl p-5 border space-y-3.5 transition-all duration-300 ${isDark ? "bg-linear-to-br from-teal-950/25 via-slate-900 to-indigo-950/20 border-teal-500/20" : "bg-linear-to-br from-teal-50/40 via-white to-indigo-50/25 border-teal-200 shadow-sm"}`}>
              <div className={`pb-2 border-b ${isDark ? "border-slate-800" : "border-slate-100"}`}>
                <div className="flex justify-between items-center">
                  <h4 className={`font-extrabold text-sm ${isDark ? "text-white" : "text-slate-900"}`}>Kemakmuran Sultan</h4>
                  <span className={`text-[8px] font-mono border px-2.5 py-0.5 rounded-full uppercase tracking-wider font-extrabold ${isDark ? "bg-teal-500/15 border-teal-500/30 text-teal-400" : "bg-teal-100 border-teal-200 text-teal-800"}`}>OPSIONAL</span>
                </div>
                <p className={`text-[10px] mt-0.5 ${isDark ? "text-slate-400" : "text-slate-500"}`}>Mulai IDR 19k / bulan untuk ekspor</p>
              </div>
              <ul className={`text-xs space-y-2 ${isDark ? "text-slate-350" : "text-slate-650"}`}>
                <li className="flex items-center gap-2"><Zap className="h-4 w-4 text-teal-500 shrink-0" /> Ekspor unduh instan Excel Pajak Daerah</li>
                <li className="flex items-center gap-2"><Zap className="h-4 w-4 text-teal-500 shrink-0" /> Konsolidasi multi-cabang warung</li>
                <li className="flex items-center gap-2"><Zap className="h-4 w-4 text-teal-500 shrink-0" /> Cetak nota struk printer thermal Bluetooth</li>
                <li className="flex items-center gap-2"><Zap className="h-4 w-4 text-teal-500 shrink-0" /> Akses model asisten super kencang</li>
              </ul>
            </div>
          </div>
        </section>

        {/* MODULE 8: FINAL CTA */}
        <section className={`border-t py-24 px-6 text-center space-y-6 transition-all duration-300 ${isDark ? "bg-radial from-slate-900 via-slate-950 to-slate-950 border-slate-900" : "bg-radial from-white via-slate-50 to-slate-100/95 border-slate-200"}`}>
          <div className="max-w-2xl mx-auto space-y-2">
            <h2 className={`text-3xl sm:text-4.5xl font-black tracking-tight ${isDark ? "text-white" : "text-slate-950"}`}>Berapa Target Laba Warung Anda Hari Ini?</h2>
            <p className={`text-xs sm:text-sm ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Bergabunglah bersama belasan ribu pebisnis warung makan Nusantara untuk menghentikan modal boncos harian gratis dipandu asisten AI bersahabat!
            </p>
          </div>

          <div className="max-w-xs mx-auto pt-2 space-y-2">
            <button
              onClick={() => router.push("/register")}
              className="w-full bg-linear-to-r from-emerald-600 to-teal-500 hover:opacity-95 text-white font-black text-xs py-4 rounded-xl shadow-xl transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
            >
              Daftar Buku Kas Toko Sekarang 🚀
            </button>
            <p className={`text-[10px] font-mono tracking-wider ${isDark ? "text-slate-500" : "text-slate-500"}`}>Tanpa kartu kredit • Pembuatan akun gratis • Mulai 15 Detik</p>
          </div>
        </section>

        <footer className={`mt-auto py-8 text-center text-[10px] border-t transition-all duration-300 ${isDark ? "bg-slate-950 border-slate-900 text-slate-600" : "bg-slate-100 border-slate-202 text-slate-500"}`}>
          <p>© 2026 WargaFinance AI. Pembukuan & Edukasi Finansial Terakreditasi Mandiri Nusantara.</p>
        </footer>
      </div>
    );
  }

  // --- CASE 2: USER IS SECURELY LOGGED IN -> Show full-fledged analytical tabs workspace ---
  const isDark = theme === "dark";

  return (
    <div className={`h-screen w-screen flex flex-col ${isDark ? "theme-dark bg-slate-950 text-slate-100" : "theme-light bg-slate-50 text-slate-900"} font-sans overflow-hidden transition-all duration-300`}>
      
      {/* Top Professional Navigation header panel */}
      <header className={`h-16 shrink-0 ${isDark ? "bg-slate-900 border-b border-slate-800/80" : "bg-white border-b border-slate-200"} px-4 sm:px-6 flex items-center justify-between shadow-md relative z-20 transition-all duration-300`}>
        <div className="flex items-center space-x-2.5">
          <div className="h-8.5 w-8.5 rounded-lg bg-linear-to-tr from-emerald-600 to-teal-500 font-bold text-white flex items-center justify-center text-sm shadow animate-pulse">
            <Building2 className="h-4.5 w-4.5" />
          </div>
          <div>
            <h1 className="text-sm font-black leading-none tracking-tight">
              WargaFinance <span className="text-teal-500">AI</span>
            </h1>
            <span className={`text-[8px] uppercase font-mono tracking-widest ${isDark ? "text-slate-500" : "text-slate-400"}`}>Workspace Toko Aktif</span>
          </div>
        </div>

        {/* Desktop inline target indicators */}
        <div className={`hidden md:flex items-center space-x-4 text-xs font-semibold font-mono ${isDark ? "text-slate-400" : "text-slate-500"}`}>
          <span>Target Keuntungan Harian: <strong className={isDark ? "text-teal-300" : "text-teal-600"}>Rp {targetLaba.toLocaleString("id-ID")}</strong></span>
          <span className="w-1.5 h-1.5 bg-slate-300 dark:bg-slate-800 rounded-full"></span>
          <span>Catatan: <strong className={isDark ? "text-emerald-400" : "text-emerald-600"}>{transactions.length} Rekor</strong></span>
        </div>

        {/* CONTROLS (THEME TOGGLER + LOGOUT) */}
        <div className="flex items-center space-x-2.5">
          {/* THEME SWITCH IN NAVBAR */}
          <button
            onClick={toggleTheme}
            aria-label={isDark ? "Mode Terang" : "Mode Gelap"}
            title={isDark ? "Ganti ke Mode Terang (Nyaman di Mata)" : "Ganti ke Mode Gelap"}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-[11px] font-bold transition-all duration-200 cursor-pointer shadow-sm ${
              isDark 
                ? "bg-slate-950 hover:bg-slate-800 border-slate-800 text-slate-300 hover:text-yellow-400" 
                : "bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700 hover:text-indigo-600"
            }`}
          >
            {isDark ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden xs:inline">Mode Terang</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-indigo-500" />
                <span className="hidden xs:inline">Mode Gelap</span>
              </>
            )}
          </button>

          {/* LOGOUT SESSION ACTION */}
          <button
            onClick={() => {
              // No double confirmation alert. Action triggers immediately to keep loading transitions perfect.
              logoutUser();
            }}
            title="Keluar Sesi Toko"
            className={`flex items-center justify-center space-x-1.5 text-[11px] font-bold px-3.5 py-2.5 rounded-xl transition-all cursor-pointer shadow-sm ${
              isDark 
                ? "text-slate-400 hover:text-red-400 bg-slate-950 border-slate-800 hover:bg-slate-900 border" 
                : "text-slate-600 hover:text-red-550 bg-white border-slate-200 hover:bg-slate-100 border"
            }`}
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Tutup Toko</span>
          </button>
        </div>
      </header>

      {/* CORE NAVIGATION TABS RAIL (FOR HIGHER ACCESSIBILITY) */}
      <nav className={`h-12 border-b ${isDark ? "border-slate-800 bg-slate-950" : "border-slate-200 bg-slate-100/60"} px-4 flex items-center justify-start gap-1 relative z-10 shrink-0 transition-all duration-300`}>
        <button
          onClick={() => setActiveTab("chat")}
          className={`px-4 h-full flex items-center space-x-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === "chat" 
              ? isDark 
                ? "border-emerald-500 text-white bg-slate-900/40" 
                : "border-emerald-600 text-emerald-800 bg-white shadow-sm"
              : isDark 
                ? "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/10"
                : "border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-200/50"
          }`}
        >
          <MessageCircle className="h-4 w-4" />
          <span>Obrolan Asisten AI</span>
        </button>

        <button
          onClick={() => setActiveTab("dashboard")}
          className={`px-4 h-full flex items-center space-x-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === "dashboard" 
              ? isDark 
                ? "border-emerald-500 text-white bg-slate-900/40" 
                : "border-emerald-600 text-emerald-800 bg-white shadow-sm"
              : isDark 
                ? "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/10"
                : "border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-200/50"
          }`}
        >
          <BarChart3 className="h-4 w-4" />
          <span>Analitik Holistik</span>
        </button>

        <button
          onClick={() => setActiveTab("education")}
          className={`px-4 h-full flex items-center space-x-2 text-xs font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === "education" 
              ? isDark 
                ? "border-emerald-500 text-white bg-slate-900/40" 
                : "border-emerald-600 text-emerald-800 bg-white shadow-sm"
              : isDark 
                ? "border-transparent text-slate-500 hover:text-slate-300 hover:bg-slate-900/10"
                : "border-transparent text-slate-500 hover:text-slate-700 hover:bg-slate-200/50"
          }`}
        >
          <BookOpen className="h-4 w-4" />
          <span>Pojok Edukasi</span>
        </button>
      </nav>

      {/* RENDER ACTIVE SCREEN */}
      <div className="flex-1 overflow-hidden flex flex-col relative">
        {activeTab === "chat" && <ChatInterface />}
        {activeTab === "dashboard" && <DashboardUI />}
        {activeTab === "education" && <EducationList />}
      </div>

    </div>
  );
}
