"use client";

import React, { useState, useEffect } from "react";
import { 
  BarChart3, 
  TrendingUp, 
  TrendingDown, 
  Plus, 
  Trash2, 
  Filter, 
  Search, 
  Sparkles,
  Calendar,
  Layers,
  Calculator,
  Info,
  Clock,
  Check,
  AlertTriangle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useChatStore, Transaction } from "../chat/chatStore";

export default function DashboardUI() {
  const { 
    transactions, 
    targetLaba, 
    setTargetLaba, 
    addTransaction, 
    deleteTransaction,
    user 
  } = useChatStore();

  const [mounted, setMounted] = useState(false);

  // Sub-navigation view state
  const [activeSubTab, setActiveSubTab] = useState<"ikhtisar" | "historis">("ikhtisar");

  // Manual logging form states
  const [showAddForm, setShowAddForm] = useState(false);
  const [manualDesk, setManualDesk] = useState("");
  const [manualNom, setManualNom] = useState("");
  const [manualType, setManualType] = useState<"pemasukan" | "pengeluaran">("pemasukan");
  const [manualCat, setManualCat] = useState("penjualan");
  const [manualDate, setManualDate] = useState("");

  // Filtering ledger states
  const [filterType, setFilterType] = useState<"all" | "pemasukan" | "pengeluaran">("all");
  const [filterCat, setFilterCat] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  // Targets harian input state
  const [targetInput, setTargetInput] = useState(String(targetLaba));

  // Sandbox-safe inline delete confirmation code
  const [deleteIdConfirm, setDeleteIdConfirm] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    setManualDate(new Date().toISOString().split("T")[0]);
  }, []);

  if (!mounted) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-slate-900 text-slate-400">
        <p className="text-xs font-mono">Memuat Dashboard Analitis...</p>
      </div>
    );
  }

  // Handle manual transaction creations
  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    const nominalNum = Number(manualNom.replace(/\D/g, ""));
    const desc = manualDesk.trim();

    if (!desc || isNaN(nominalNum) || nominalNum <= 0) {
      alert("Masukkan deskripsi valid dan nominal jualan di atas Rp 0!");
      return;
    }

    addTransaction(desc, nominalNum, manualType, manualCat, manualDate);
    setManualDesk("");
    setManualNom("");
    setShowAddForm(false);
  };

  // Compute metrics
  const totalPemasukan = transactions
    .filter((tx) => tx.tipe === "pemasukan")
    .reduce((sum, tx) => sum + tx.nominal, 0);

  const totalPengeluaran = transactions
    .filter((tx) => tx.tipe === "pengeluaran")
    .reduce((sum, tx) => sum + tx.nominal, 0);

  const labaBersihReal = totalPemasukan - totalPengeluaran;
  const progressPercent = Math.min(100, Math.round((Math.max(0, labaBersihReal) / (targetLaba || 1)) * 100));

  // Compute category-wise totals for visual diagram bars
  const catPenjualan = transactions.filter(t => t.tipe === "pemasukan" && t.kategori === "penjualan").reduce((sum, t) => sum + t.nominal, 0);
  const catBahanBaku = transactions.filter(t => t.tipe === "pengeluaran" && t.kategori === "bahan_baku").reduce((sum, t) => sum + t.nominal, 0);
  const catOperasional = transactions.filter(t => t.tipe === "pengeluaran" && t.kategori === "operasional").reduce((sum, t) => sum + t.nominal, 0);
  const catPrive = transactions.filter(t => t.kategori === "pribadi" || t.kategori === "prive").reduce((sum, t) => sum + t.nominal, 0);

  // Maximum benchmark for beautiful relative visual scaling
  const chartMaxBenchmark = Math.max(catPenjualan, catBahanBaku, catOperasional, catPrive, 1000);

  // Change target harian
  const handleSaveTarget = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(targetInput.replace(/\D/g, ""), 10);
    if (!isNaN(num) && num > 0) {
      setTargetLaba(num);
    }
  };

  // Currency format IDR helper
  const formatIDR = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(num);
  };

  // Custom date format into polite Indonesian style (e.g. "Selasa, 26 Mei 2026")
  const formatIndoDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
      const months = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
      ];
      return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    } catch {
      return dateStr;
    }
  };

  // Filter lists inside history logs
  const filteredList = transactions.filter((tx) => {
    const matchType = filterType === "all" || tx.tipe === filterType;
    const matchCat = filterCat === "all" || tx.kategori === filterCat;
    const matchSearch = tx.deskripsi.toLowerCase().includes(searchTerm.toLowerCase()) ||
                        tx.kategori.toLowerCase().includes(searchTerm.toLowerCase());
    return matchType && matchCat && matchSearch;
  });

  // Category labels translator
  const translateCat = (cat: string) => {
    const mapping: Record<string, string> = {
      penjualan: "Penjualan Barang",
      prive: "Ambil Pribadi (Prive)",
      bahan_baku: "Bahan Baku Kulakan",
      operasional: "Biaya Operasional",
      pribadi: "Pengeluaran Pribadi",
      kerugian: "Kerugian Barang",
      lain_lain: "Lain-Lain Usaha"
    };
    return mapping[cat] || cat;
  };

  // Category color mapper
  const getCatColor = (cat: string) => {
    switch (cat) {
      case "penjualan": return "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
      case "bahan_baku": return "bg-indigo-500/10 text-indigo-400 border-indigo-500/20";
      case "operasional": return "bg-amber-500/10 text-amber-400 border-amber-500/20";
      case "pribadi": return "bg-rose-500/10 text-rose-400 border-rose-500/20";
      case "kerugian": return "bg-red-500/10 text-red-400 border-red-500/20";
      default: return "bg-slate-500/10 text-slate-400 border-slate-500/20";
    }
  };

  // Advice Generator based on Indonesian SME metrics
  const calculateOverheadScore = () => {
    if (totalPemasukan === 0) return { status: "Aman", ratio: 0, advice: "Pembukuan Anda masih bersih. Laporkan jualan pertama di chat untuk melihat ulasan performa usaha!" };
    const ratio = totalPengeluaran / totalPemasukan;
    if (ratio > 0.85) {
      return {
        status: "Rawan (Bocor Kas)",
        ratio,
        advice: "Waspada! Pengeluaran melebihi 85% pemasukan. Kas harian warung terancam habis terkikis modal. Sebisa mungkin batasi ambil kas untuk keperluan pribadi (prive) atau alihkan belanja bahan pokok ke pasar induk yang lebih murah."
      };
    } else if (ratio > 0.5) {
      return {
        status: "Perlu Awasi Biaya",
        ratio,
        advice: "Pengeluaran berada di rentang 50%-85% pemasukan. Selidiki pengeluaran operasional sekunder dan naikkan frekuensi promosi agar penjualan porsi harian meroket!"
      };
    }
    return {
      status: "Sangat Sehat",
      ratio,
      advice: "Mantap jiwa! Biaya pengeluaran terkendali di bawah 50% dari uang masuk. Pertahankan kontrol stok ini, kumpulkan keuntungan sebagai tabungan ekspansi toko!"
    };
  };

  const overheadAudit = calculateOverheadScore();

  // Group transactions by date for Daily History list representation
  const getTransactionsByDate = () => {
    const groups: Record<string, Transaction[]> = {};
    transactions.forEach((tx) => {
      const date = tx.tanggal;
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(tx);
    });

    // Sort descending by date YYYY-MM-DD
    return Object.keys(groups)
      .sort((a, b) => b.localeCompare(a))
      .map((date) => {
        const txs = groups[date];
        const pemasukan = txs.filter((t) => t.tipe === "pemasukan").reduce((sum, t) => sum + t.nominal, 0);
        const pengeluaran = txs.filter((t) => t.tipe === "pengeluaran").reduce((sum, t) => sum + t.nominal, 0);
        const untungBersih = pemasukan - pengeluaran;

        return {
          date,
          transactions: txs,
          pemasukan,
          pengeluaran,
          untungBersih,
        };
      });
  };

  const dailyHistoryGroups = getTransactionsByDate();

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-900 text-slate-100 overflow-y-auto p-4 sm:p-6 space-y-6">
      
      {/* PROFILE HEADER COCKPIT */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-gradient-to-tr from-slate-950 via-slate-950 to-emerald-950/20 p-5 border border-slate-800 rounded-3xl">
        <div className="space-y-1">
          <span className="text-[10px] font-mono tracking-widest font-black text-teal-400 uppercase block">Kabin Finansial UMKM</span>
          <h1 className="text-xl font-extrabold tracking-tight text-white flex flex-wrap items-center gap-2">
            {user?.shopName || "Warung Mitra Digital"}
            <span className="bg-emerald-500/10 text-emerald-400 text-[9px] px-2 py-0.5 rounded border border-emerald-900 font-bold font-mono">
              Status: Mandiri Pelaku UMKM
            </span>
          </h1>
          <p className="text-xs text-slate-400">
            Pemilik Usaha: <strong className="text-slate-300">{user?.ownerName || "Buku Kas"}</strong> • Sektor: {user?.category || "Toko Ritel"}
          </p>
        </div>

        {/* Change Target Net Profit form inline bar */}
        <form onSubmit={handleSaveTarget} className="bg-slate-900 border border-slate-800 p-2.5 rounded-2xl flex items-center gap-2 max-w-sm shrink-0">
          <div className="text-left shrink-0">
            <label className="text-[8px] uppercase tracking-wider font-extrabold text-slate-500 block leading-none">TARGET KEUNTUNGAN</label>
            <span className="text-xs text-slate-300 font-bold">{formatIDR(targetLaba)}</span>
          </div>
          <div className="w-[1px] h-6 bg-slate-800"></div>
          <input
            type="text"
            placeholder="Ketik target baru..."
            value={targetInput}
            onChange={(e) => setTargetInput(e.target.value.replace(/\D/g, ""))}
            className="bg-slate-950 border border-slate-850 text-white rounded-xl px-2.5 py-1 text-xs focus:outline-none w-28 focus:border-emerald-500 transition-colors"
          />
          <button
            type="submit"
            className="bg-emerald-600 hover:bg-emerald-500 text-white active:scale-[0.98] font-bold text-[10px] px-3 py-1.5 rounded-lg transition-all cursor-pointer"
          >
            Ubah
          </button>
        </form>
      </div>

      {/* DUAL MODE VIEW TAB SWITCH */}
      <div className="flex border-b border-slate-850">
        <button
          onClick={() => setActiveSubTab("ikhtisar")}
          className={`px-5 py-3 text-xs font-bold transition-all relative cursor-pointer ${
            activeSubTab === "ikhtisar" 
              ? "text-emerald-400 font-extrabold" 
              : "text-slate-500 hover:text-slate-300"
          }`}
        >
          <div className="flex items-center space-x-2">
            <BarChart3 className="h-4 w-4" />
            <span>📊 Ikhtisar Analitika Holistik</span>
          </div>
          {activeSubTab === "ikhtisar" && (
            <motion.div layoutId="subTabLine" className="absolute bottom-0 inset-x-0 h-0.5 bg-emerald-500" />
          )}
        </button>

        <button
          onClick={() => setActiveSubTab("historis")}
          className={`px-5 py-3 text-xs font-bold transition-all relative cursor-pointer ${
            activeSubTab === "historis" 
              ? "text-emerald-400 font-extrabold" 
              : "text-slate-500 hover:text-slate-300"
          }`}
        >
          <div className="flex items-center space-x-2">
            <Clock className="h-4 w-4" />
            <span>🕰️ History Catatan Harian</span>
          </div>
          {activeSubTab === "historis" && (
            <motion.div layoutId="subTabLine" className="absolute bottom-0 inset-x-0 h-0.5 bg-emerald-500" />
          )}
        </button>
      </div>

      {activeSubTab === "ikhtisar" ? (
        <>
          {/* CORE STATISTIC METRICS PANEL CARDS (BENTO STYLE) */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            
            {/* Metric 1: Total Pemasukan */}
            <div className="bg-slate-950 p-4.5 rounded-2xl border border-slate-850 flex items-start justify-between relative overflow-hidden">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-450 uppercase tracking-widest block font-extrabold">Total Penjualan</span>
                <h3 className="text-lg font-black text-emerald-400">{formatIDR(totalPemasukan)}</h3>
                <p className="text-[10.5px] text-slate-500 font-sans">Semua pemasukan kotor terdaftar</p>
              </div>
              <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400">
                <TrendingUp className="h-5 w-5" />
              </div>
            </div>

            {/* Metric 2: Total Pengeluaran */}
            <div className="bg-slate-950 p-4.5 rounded-2xl border border-slate-850 flex items-start justify-between relative overflow-hidden">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-450 uppercase tracking-widest block font-extrabold">Total Pengeluaran</span>
                <h3 className="text-lg font-black text-red-400">{formatIDR(totalPengeluaran)}</h3>
                <p className="text-[10.5px] text-slate-500 font-sans">Bahan baku kulakan & operasional</p>
              </div>
              <div className="p-2.5 bg-red-500/10 rounded-xl text-red-400">
                <TrendingDown className="h-5 w-5" />
              </div>
            </div>

            {/* Metric 3: Untung Bersih harian */}
            <div className="bg-slate-950 p-4.5 rounded-2xl border border-slate-850 flex items-start justify-between relative overflow-hidden">
              <div className="space-y-1">
                <span className="text-[10px] text-slate-450 uppercase tracking-widest block font-extrabold">Keuntungan Bersih</span>
                <h3 className={`text-lg font-black ${labaBersihReal >= 0 ? "text-teal-300" : "text-rose-400"}`}>
                  {formatIDR(labaBersihReal)}
                </h3>
                <p className="text-[10.5px] text-slate-500 font-sans">Sisa pendapatan bersih bawa pulang</p>
              </div>
              <div className={`p-2.5 rounded-xl ${labaBersihReal >= 0 ? "bg-teal-500/10 text-teal-400" : "bg-rose-500/10 text-rose-400"}`}>
                <Calculator className="h-5 w-5" />
              </div>
            </div>

            {/* Metric 4: Progress Target */}
            <div className="bg-slate-950 border border-slate-850 p-4.5 rounded-2xl relative flex flex-col justify-between">
              <div className="flex justify-between items-center text-[10px] text-slate-450 uppercase font-black tracking-widest">
                <span>Pencapaian Target</span>
                <span className="text-emerald-400 font-bold">{progressPercent}%</span>
              </div>
              
              <div className="space-y-2 mt-2">
                <div className="w-full bg-slate-900 h-2.5 border border-slate-800 rounded-full overflow-hidden">
                  <div 
                    className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  ></div>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-450 font-medium font-mono">
                  <span>Untung: {formatIDR(Math.max(0, labaBersihReal))}</span>
                  <span>Target: {formatIDR(targetLaba)}</span>
                </div>
              </div>
            </div>

          </div>

          {/* DIAGNOSIS & SVG CUSTOM CHART BARS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            
            {/* Column 1: AI Advisor Diagnosis */}
            <div className="lg:col-span-4 bg-slate-950 border border-slate-850 p-5 rounded-2xl space-y-4 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-center space-x-2 text-xs font-bold text-amber-400 bg-amber-950/20 border border-amber-900/40 p-2 rounded-xl">
                  <Sparkles className="h-4 w-4 animate-pulse text-amber-400 shrink-0" />
                  <span>Saran Keuangan WargaFinance</span>
                </div>

                <div className="space-y-1">
                  <h4 className="text-[10px] font-mono text-slate-450 uppercase tracking-wider">Rasio Pengeluaran Modal</h4>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className={`h-2 w-2 rounded-full ${overheadAudit.status.includes("Rawan") ? "bg-red-500 animate-ping" : overheadAudit.status.includes("Awasi") ? "bg-amber-500" : "bg-emerald-500"}`}></span>
                    <span className="text-xs font-extrabold text-white">Kelayakan: {overheadAudit.status}</span>
                  </div>
                </div>

                <p className="text-xs text-slate-350 leading-relaxed font-sans">
                  &quot;{overheadAudit.advice}&quot;
                </p>
              </div>

              <div className="pt-3 border-t border-slate-900 text-center">
                <div className="text-[9px] text-slate-500 flex items-center justify-center gap-1 font-mono">
                  <Info className="h-3.5 w-3.5" />
                  <span>Kalkulasi pembobotan dinamis pengeluaran harian</span>
                </div>
              </div>
            </div>

            {/* Column 2: Pure Visual SVG Bar charts representation of Categories */}
            <div className="lg:col-span-8 bg-slate-950 border border-slate-850 p-5 rounded-2xl space-y-4">
              <div className="flex justify-between items-center pb-2.5 border-b border-slate-900">
                <div>
                  <h4 className="text-xs font-extrabold text-white">Proporsional Struktur Kasir</h4>
                  <p className="text-[10px] text-slate-500">Visual perbandingan nominal kategori operasional</p>
                </div>
                <span className="bg-slate-900 text-[10px] font-mono border border-slate-800 px-2.5 py-1 rounded text-slate-400 font-bold uppercase">
                  Kumulatif Jurnal
                </span>
              </div>

              {/* Pure SVG responsive bar representation */}
              <div className="h-44 flex items-end justify-around pt-6 pb-2 px-4 bg-slate-900/30 border border-slate-850 rounded-xl relative">
                
                {/* Horizontal Grid guidelines */}
                <div className="absolute inset-x-0 top-1/4 border-t border-slate-850/40 pointer-events-none"></div>
                <div className="absolute inset-x-0 top-2/4 border-t border-slate-850/40 pointer-events-none"></div>
                <div className="absolute inset-x-0 top-3/4 border-t border-slate-850/40 pointer-events-none"></div>

                {transactions.length === 0 ? (
                  <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-500 italic pb-5">
                    Data transaksi masih kosong. Laporan belum terbentuk.
                  </div>
                ) : (
                  <>
                    {/* Bar 1: Penjualan */}
                    <div className="flex flex-col items-center gap-1 group relative z-10 w-20">
                      <div className="text-[9px] font-mono text-emerald-400 font-bold mb-0.5 whitespace-nowrap">
                        {formatIDR(catPenjualan)}
                      </div>
                      <div className="w-8 h-24 bg-slate-950/60 border border-slate-800/60 rounded-lg relative overflow-hidden flex flex-col justify-end font-sans">
                        <div 
                          className="w-full bg-emerald-500 hover:bg-emerald-400 transition-all shadow-[0_0_12px_rgba(16,185,129,0.3)] rounded-b-md"
                          style={{ 
                            height: `${Math.max(4, (catPenjualan / chartMaxBenchmark) * 100)}%` 
                          }}
                        ></div>
                      </div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase font-mono tracking-wider mt-1 truncate max-w-full">Penjualan</span>
                    </div>

                    {/* Bar 2: Bahan Baku */}
                    <div className="flex flex-col items-center gap-1 group relative z-10 w-20">
                      <div className="text-[9px] font-mono text-indigo-400 font-bold mb-0.5 whitespace-nowrap">
                        {formatIDR(catBahanBaku)}
                      </div>
                      <div className="w-8 h-24 bg-slate-950/60 border border-slate-800/60 rounded-lg relative overflow-hidden flex flex-col justify-end font-sans font-sans">
                        <div 
                          className="w-full bg-indigo-500 hover:bg-indigo-400 transition-all shadow-[0_0_12px_rgba(99,102,241,0.3)] rounded-b-md"
                          style={{ 
                            height: `${Math.max(4, (catBahanBaku / chartMaxBenchmark) * 100)}%` 
                          }}
                        ></div>
                      </div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase font-mono tracking-wider mt-1 truncate max-w-full">Bahan Baku</span>
                    </div>

                    {/* Bar 3: Operasional */}
                    <div className="flex flex-col items-center gap-1 group relative z-10 w-20">
                      <div className="text-[9px] font-mono text-amber-400 font-bold mb-0.5 whitespace-nowrap">
                        {formatIDR(catOperasional)}
                      </div>
                      <div className="w-8 h-24 bg-slate-950/60 border border-slate-800/60 rounded-lg relative overflow-hidden flex flex-col justify-end font-sans">
                        <div 
                          className="w-full bg-amber-500 hover:bg-amber-400 transition-all shadow-[0_0_12px_rgba(245,158,11,0.3)] rounded-b-md"
                          style={{ 
                            height: `${Math.max(4, (catOperasional / chartMaxBenchmark) * 100)}%` 
                          }}
                        ></div>
                      </div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase font-mono tracking-wider mt-1 truncate max-w-full">Operas.</span>
                    </div>

                    {/* Bar 4: Prive / Pribadi */}
                    <div className="flex flex-col items-center gap-1 group relative z-10 w-20">
                      <div className="text-[9px] font-mono text-rose-400 font-bold mb-0.5 whitespace-nowrap">
                        {formatIDR(catPrive)}
                      </div>
                      <div className="w-8 h-24 bg-slate-950/60 border border-slate-800/60 rounded-lg relative overflow-hidden flex flex-col justify-end font-sans">
                        <div 
                          className="w-full bg-rose-500 hover:bg-rose-450 transition-all shadow-[0_0_12px_rgba(244,63,94,0.3)] rounded-b-md"
                          style={{ 
                            height: `${Math.max(4, (catPrive / chartMaxBenchmark) * 100)}%` 
                          }}
                        ></div>
                      </div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase font-mono tracking-wider mt-1 truncate max-w-full">Prive</span>
                    </div>
                  </>
                )}
              </div>
            </div>

          </div>

          {/* LOWER PANEL: TRANSACTION LEDGER WITH MANUAL INPUTS */}
          <div className="bg-slate-950 border border-slate-850 p-5 rounded-3xl space-y-5">
            
            {/* Action headers bar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-900">
              <div>
                <h3 className="text-sm font-extrabold text-white">Jurnal Kasir Manual</h3>
                <p className="text-[11px] text-slate-500">Koreksi daftar transaksi pembukuan langsung atau input mandiri</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setShowAddForm(!showAddForm)}
                  className="bg-teal-600 hover:bg-teal-550 active:scale-[0.98] text-white text-xs font-bold px-4 py-2 rounded-xl transition-all flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  <span>{showAddForm ? "Sembunyikan Form" : "Tambah Transaksi Manual"}</span>
                </button>
              </div>
            </div>

            {/* INPUT FORM MANUAL ACCORDION SECTION */}
            <AnimatePresence>
              {showAddForm && (
                <motion.form 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleAddManual}
                  className="bg-slate-900/60 p-4 rounded-2xl border border-slate-850 grid grid-cols-1 md:grid-cols-12 gap-4 overflow-hidden"
                >
                  <div className="md:col-span-3 space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Deskripsi Transaksi</label>
                    <input
                      type="text"
                      placeholder="Contoh: Jual ayam penyet 10 porsi..."
                      value={manualDesk}
                      onChange={(e) => setManualDesk(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-xl px-3 py-2.5 focus:outline-none focus:border-emerald-500 transition-colors"
                      required
                    />
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Nominal</label>
                    <input
                      type="text"
                      placeholder="Contoh: 150000"
                      value={manualNom}
                      onChange={(e) => setManualNom(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-xl px-3 py-2.5 focus:outline-none focus:border-emerald-500 transition-colors"
                      required
                    />
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Hari/Tanggal</label>
                    <input
                      type="date"
                      value={manualDate}
                      onChange={(e) => setManualDate(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500"
                      required
                    />
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Tipe</label>
                    <select
                      value={manualType}
                      onChange={(e) => {
                        const newT = e.target.value as "pemasukan" | "pengeluaran";
                        setManualType(newT);
                        setManualCat(newT === "pemasukan" ? "penjualan" : "bahan_baku");
                      }}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl px-3 py-2.5 cursor-pointer"
                    >
                      <option value="pemasukan">Pemasukan (Uang Masuk)</option>
                      <option value="pengeluaran">Pengeluaran (Uang Keluar)</option>
                    </select>
                  </div>

                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Kategori</label>
                    <select
                      value={manualCat}
                      onChange={(e) => setManualCat(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl px-3 py-2.5 cursor-pointer"
                    >
                      {manualType === "pemasukan" ? (
                        <>
                          <option value="penjualan">Penjualan Barang / Jasa</option>
                          <option value="prive">Suntikan Dana Modal</option>
                          <option value="lain_lain">Lain-Lain Pendapatan</option>
                        </>
                      ) : (
                        <>
                          <option value="bahan_baku">Bahan Baku (Kulakan)</option>
                          <option value="operasional">Operasional (Gas/Token/Sewa)</option>
                          <option value="pribadi">Pengeluaran Pribadi (Prive)</option>
                          <option value="kerugian">Kerugian Barang Rusak</option>
                          <option value="lain_lain">Lain-Lain Sektor</option>
                        </>
                      )}
                    </select>
                  </div>

                  <div className="md:col-span-1 flex items-end">
                    <button
                      type="submit"
                      className="w-full bg-emerald-600 hover:bg-emerald-500 text-white active:scale-[0.97] font-bold text-xs py-2.5 rounded-xl transition-all h-max cursor-pointer"
                    >
                      Simpan
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            {/* LEDGER FILTER DRUM CONTROLS */}
            <div className="flex flex-wrap items-center gap-3 bg-slate-900/40 p-3 rounded-2xl border border-slate-850">
              <div className="flex items-center space-x-2 text-slate-500 shrink-0">
                <Filter className="h-4 w-4" />
                <span className="text-[10px] uppercase font-bold tracking-wider font-mono">Saring Jurnal:</span>
              </div>

              {/* Type Filter */}
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value as any)}
                className="bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl px-3 py-1.5 focus:outline-none cursor-pointer"
              >
                <option value="all">Semua Alur Kas</option>
                <option value="pemasukan">Tampilkan Pemasukan</option>
                <option value="pengeluaran">Tampilkan Pengeluaran</option>
              </select>

              {/* Category Filter */}
              <select
                value={filterCat}
                onChange={(e) => setFilterCat(e.target.value)}
                className="bg-slate-950 border border-slate-800 text-xs text-slate-300 rounded-xl px-3 py-1.5 focus:outline-none cursor-pointer"
              >
                <option value="all">Semua Kategori</option>
                <option value="penjualan">Kategori: Penjualan</option>
                <option value="bahan_baku">Kategori: Bahan Baku</option>
                <option value="operasional">Kategori: Operasional</option>
                <option value="pribadi">Kategori: Pribadi (Prive)</option>
                <option value="kerugian">Kategori: Kerugian</option>
                <option value="lain_lain">Kategori: Lain-Lain</option>
              </select>

              {/* Search input field text */}
              <div className="flex-1 min-w-[200px] relative">
                <input
                  type="text"
                  placeholder="Cari deskripsi (contoh: 'minyak', 'penjualan')..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-600 rounded-xl pl-8.5 pr-3 py-1.5 focus:outline-none focus:border-emerald-500 transition-colors"
                />
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-600" />
              </div>
            </div>

            {/* ACTUAL FILTERED METRICS DATA LIST */}
            <div className="overflow-x-auto border border-slate-850 rounded-2xl max-h-[380px] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
              <table className="w-full text-left text-xs border-collapse font-sans relative">
                <thead className="sticky top-0 z-10 bg-slate-900 border-b border-slate-850 text-slate-450 uppercase tracking-wider font-mono font-black text-[9px] h-11 shadow-[0_1px_3px_rgba(0,0,0,0.4)]">
                  <tr>
                    <th className="px-4">Tanggal Rekor</th>
                    <th className="px-4">Uraian / Deskripsi</th>
                    <th className="px-4">Kategori Akun</th>
                    <th className="px-4 text-right">Nominal Arus</th>
                    <th className="px-4 text-center">Aksi Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850 bg-slate-950/20 text-slate-300">
                  {filteredList.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-500 italic">
                        Tidak ada rekam kasir yang sesuai dengan parameter saringan.
                      </td>
                    </tr>
                  ) : (
                    filteredList.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-900/40 transition-colors h-11">
                        <td className="px-4 font-mono text-[10px] text-slate-450 whitespace-nowrap">
                          {formatIndoDate(tx.tanggal)}
                        </td>
                        <td className="px-4 font-semibold text-white">
                          {tx.deskripsi}
                        </td>
                        <td className="px-4">
                          <span className={`px-2 py-0.5 rounded border text-[10px] ${getCatColor(tx.kategori)}`}>
                            {translateCat(tx.kategori)}
                          </span>
                        </td>
                        <td className={`px-4 text-right font-bold whitespace-nowrap ${tx.tipe === "pemasukan" ? "text-emerald-450" : "text-rose-400"}`}>
                          {tx.tipe === "pemasukan" ? "+" : "-"} {formatIDR(tx.nominal)}
                        </td>
                        <td className="px-4 text-center">
                          {deleteIdConfirm === tx.id ? (
                            <div className="flex items-center justify-center gap-1.5">
                              <button
                                onClick={() => {
                                  deleteTransaction(tx.id);
                                  setDeleteIdConfirm(null);
                                }}
                                className="bg-red-600 hover:bg-red-500 border border-red-500 text-white font-bold text-[10px] px-2 py-1 rounded transition-colors cursor-pointer"
                              >
                                Yakin?
                              </button>
                              <button
                                onClick={() => setDeleteIdConfirm(null)}
                                className="bg-slate-800 hover:bg-slate-700 text-slate-350 font-bold text-[10px] px-2 py-1 rounded transition-colors cursor-pointer"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setDeleteIdConfirm(tx.id)}
                              className="text-slate-500 hover:text-red-400 p-1.5 hover:bg-red-950/20 border border-transparent hover:border-red-500/10 rounded-lg transition-all cursor-pointer inline-flex items-center"
                              title="Hapus Rekor"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

          </div>
        </>
      ) : (
        /* DAILY HISTORY GROUPING VIEW MODULE (TAMBAHKAN MENU UNTUK HISTORY HARIAN) */
        <div className="space-y-6">
          <div className="bg-slate-950 border border-slate-850 p-5 rounded-3xl space-y-2">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
              <Calendar className="h-4.5 w-4.5 text-emerald-400" />
              <span>Sirkulasi Rekap History Harian</span>
            </h3>
            <p className="text-xs text-slate-450 leading-relaxed max-w-2xl">
              Urutan rekam catatan keuangan yang dikelompokkan otomatis per hari jualan demi menguji performa pembukuan, kebocoran uang modal (prive), serta surplus bersih secara bertingkat.
            </p>
          </div>

          {dailyHistoryGroups.length === 0 ? (
            <div className="bg-slate-950 border border-slate-850 p-10 rounded-3xl text-center text-slate-500 italic text-xs">
              Belum ada history transaksi tercatat. Mulailah mengetikkan jualan via menu Chat asisten atau tambah manual!
            </div>
          ) : (
            <div className="space-y-5">
              {dailyHistoryGroups.map((group) => {
                const untungFormat = formatIDR(group.untungBersih);
                const isSurplus = group.untungBersih >= 0;

                return (
                  <motion.div 
                    key={group.date}
                    scroll-margin="20px"
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-slate-950 border border-slate-850 rounded-2xl overflow-hidden shadow-lg"
                  >
                    
                    {/* Header bar of the specific day */}
                    <div className="bg-slate-900/90 border-b border-slate-850/80 px-4.5 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="space-y-1">
                        <span className="text-[10px] font-mono text-slate-500 uppercase font-black bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                          {group.date}
                        </span>
                        <h4 className="text-xs font-black text-white">{formatIndoDate(group.date)}</h4>
                      </div>

                      {/* Day summary row (pemasukan, pengeluaran, keuntungan) */}
                      <div className="flex flex-wrap items-center gap-4 text-xs">
                        <div className="text-left">
                          <span className="text-[8px] uppercase tracking-wider font-extrabold text-slate-550 block leading-none">UANG MASUK</span>
                          <span className="font-mono text-emerald-400 font-bold">{formatIDR(group.pemasukan)}</span>
                        </div>
                        <div className="w-[1.5px] h-5 bg-slate-800"></div>
                        <div className="text-left">
                          <span className="text-[8px] uppercase tracking-wider font-extrabold text-slate-550 block leading-none">UANG KELUAR</span>
                          <span className="font-mono text-rose-400 font-bold">{formatIDR(group.pengeluaran)}</span>
                        </div>
                        <div className="w-[1.5px] h-5 bg-slate-800"></div>
                        <div className="text-left">
                          <span className="text-[8px] uppercase tracking-wider font-extrabold text-slate-550 block leading-none">UNTUNG BERSIH</span>
                          <span className={`font-mono font-black ${isSurplus ? "text-teal-300" : "text-rose-400"}`}>
                            {untungFormat}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Detailed itemized list for this specific date */}
                    <div className="p-3.5 space-y-2 bg-slate-950/25">
                      {group.transactions.map((tx) => (
                        <div 
                          key={tx.id}
                          className="flex items-center justify-between p-3 bg-slate-900/40 hover:bg-slate-900/80 border border-slate-855 rounded-xl transition-all gap-4 text-xs"
                        >
                          <div className="space-y-1 flex-1 min-w-0">
                            <span className="font-bold text-white block truncate">{tx.deskripsi}</span>
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded border text-[9px] font-mono shrink-0 ${getCatColor(tx.kategori)}`}>
                                {translateCat(tx.kategori)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3.5 shrink-0">
                            <span className={`font-bold font-mono ${tx.tipe === "pemasukan" ? "text-emerald-450" : "text-rose-400"}`}>
                              {tx.tipe === "pemasukan" ? "+" : "-"} {formatIDR(tx.nominal)}
                            </span>

                            {deleteIdConfirm === tx.id ? (
                              <div className="flex items-center gap-1.5 font-sans">
                                <button
                                  onClick={() => {
                                    deleteTransaction(tx.id);
                                    setDeleteIdConfirm(null);
                                  }}
                                  className="bg-red-650 hover:bg-red-600 border border-red-500 text-white font-bold text-[10px] px-2 py-0.5 rounded transition-colors cursor-pointer"
                                >
                                  Yakin?
                                </button>
                                <button
                                  onClick={() => setDeleteIdConfirm(null)}
                                  className="bg-slate-800 hover:bg-slate-700 text-slate-350 font-bold text-[10px] px-2 py-0.5 rounded transition-colors cursor-pointer"
                                  title="Batal"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => setDeleteIdConfirm(tx.id)}
                                className="text-slate-500 hover:text-red-400 p-1 bg-slate-950 hover:bg-red-950/20 border border-slate-800 hover:border-red-500/10 rounded-lg transition-all cursor-pointer inline-flex items-center"
                                title="Hapus Rekor"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
