"use client";

import React, { useState, useEffect, useRef } from "react";
import { 
  Send, 
  Sparkles, 
  HelpCircle,
  TrendingDown,
  TrendingUp,
  MessageSquare,
  Bookmark,
  ChevronRight,
  ShieldCheck,
  Building,
  ArrowRight,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useChatStore, Transaction } from "./chatStore";

interface Message {
  sender: "user" | "ai";
  text: string;
  isSystem?: boolean;
  time: string;
  txDetails?: {
    deskripsi: string;
    nominal: number;
    tipe: "pemasukan" | "pengeluaran";
    kategori: string;
  };
}

// Helper function to format inline text variables (bold, italic, code backticks)
function formatInline(inlineText: string): React.ReactNode {
  if (!inlineText) return "";
  // Splits line by bold (**...**), italics (*...* or _..._), and inline code (`...`) tokens
  const sections = inlineText.split(/(\*\*.*?\*\*|\*.*?\*|_.*?_|`.*?`)/g);
  
  return sections.map((part, pIdx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={pIdx} className="font-extrabold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    } else if ((part.startsWith("*") && part.endsWith("*")) || (part.startsWith("_") && part.endsWith("_"))) {
      return (
        <em key={pIdx} className="italic font-semibold text-emerald-400">
          {part.slice(1, -1)}
        </em>
      );
    } else if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={pIdx} className="bg-slate-950 font-mono text-[10.5px] px-1 py-0.5 rounded text-teal-400 border border-slate-800">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

// Custom lightweight React 19 compatible block markdown/table/list formatter
function renderMarkdown(text: string): React.ReactNode {
  if (!text) return "";
  const lines = text.split("\n");
  const processedBlocks: React.ReactNode[] = [];
  
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    
    // 1. Parse tables starting with '|'
    if (line.trim().startsWith("|")) {
      const tableLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        tableLines.push(lines[i].trim());
        i++;
      }
      
      if (tableLines.length > 0) {
        const headerRaw = tableLines[0];
        const headers = headerRaw.split("|")
          .map(item => item.trim())
          .filter((item, idx, arr) => {
            if (idx === 0 && item === "") return false;
            if (idx === arr.length - 1 && item === "") return false;
            return true;
          });
        
        let startRowIdx = 1;
        // Skip markdown separator lines like |---|---|
        if (tableLines.length > 1 && tableLines[1].includes("-")) {
          startRowIdx = 2;
        }
        
        const rows: string[][] = [];
        for (let rIdx = startRowIdx; rIdx < tableLines.length; rIdx++) {
          const cells = tableLines[rIdx].split("|")
            .map(item => item.trim())
            .filter((item, idx, arr) => {
              if (idx === 0 && item === "") return false;
              if (idx === arr.length - 1 && item === "") return false;
              return true;
            });
          
          if (cells.length > 0) {
            rows.push(cells);
          }
        }
        
        processedBlocks.push(
          <div key={`table-block-${i}`} className="overflow-x-auto my-3 border border-slate-800/80 rounded-xl max-w-full shadow-inner animate-fade-in">
            <table className="min-w-full text-[11px] border-collapse bg-slate-950/25">
              <thead className="bg-slate-905 border-b border-slate-800/80 text-slate-350 font-bold uppercase tracking-wider font-mono text-[9px]">
                <tr>
                  {headers.map((h, hIdx) => (
                    <th key={hIdx} className="px-3 py-2 text-left font-extrabold text-slate-100">
                      {formatInline(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                {rows.map((r, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-900/40 odd:bg-slate-950/15 transition-colors">
                    {r.map((cell, cIdx) => (
                      <td key={cIdx} className="px-3 py-2 font-medium">
                        {formatInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      continue;
    }
    
    // 2. Parse bullet list items starting with '-' or '*'
    if (line.trim().startsWith("- ") || line.trim().startsWith("* ")) {
      const listItems: string[] = [];
      while (i < lines.length && (lines[i].trim().startsWith("- ") || lines[i].trim().startsWith("* "))) {
        listItems.push(lines[i].trim().slice(2));
        i++;
      }
      
      processedBlocks.push(
        <ul key={`list-block-${i}`} className="list-disc pl-5 my-2.5 space-y-1 text-xs">
          {listItems.map((item, itemIdx) => (
            <li key={itemIdx} className="text-slate-205 leading-relaxed">
              {formatInline(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // 3. Parse ordered list items with numeric prefix e.g. "1. "
    const orderedMatch = line.trim().match(/^(\d+)\.\s(.*)/);
    if (orderedMatch) {
      const listItems: string[] = [];
      while (i < lines.length) {
        const nextMatch = lines[i].trim().match(/^(\d+)\.\s(.*)/);
        if (!nextMatch) break;
        listItems.push(nextMatch[2]);
        i++;
      }

      processedBlocks.push(
        <ol key={`olist-block-${i}`} className="list-decimal pl-5 my-2.5 space-y-1 text-xs">
          {listItems.map((item, itemIdx) => (
            <li key={itemIdx} className="text-slate-205 leading-relaxed">
              {formatInline(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }
    
    // 4. Fallback: Parse normal paragraph line
    if (line.trim() !== "") {
      processedBlocks.push(
        <p key={`p-block-${i}`} className="text-xs text-slate-100 leading-relaxed my-1">
          {formatInline(line)}
        </p>
      );
    } else {
      processedBlocks.push(<div key={`spacer-${i}`} className="h-2" />);
    }
    
    i++;
  }
  
  return processedBlocks;
}

export default function ChatInterface() {
  const { user, addTransaction, targetLaba, transactions } = useChatStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [userInput, setUserInput] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [errorBanner, setErrorBanner] = useState("");

  // Interactive guidance states
  const [showGuide, setShowGuide] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("wargafinance_show_guide_v1");
      return saved === null ? true : saved === "true";
    }
    return true;
  });
  const [guideStep, setGuideStep] = useState(0);

  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Suggested fast shortcuts for Indonesian SMEs covering each analytic data category
  const TEMPLATE_SUGGESTIONS = [
    { label: "🛍️ Penjualan: Laku 12 porsi Rp 240.000", text: "Laku penjualan 12 porsi Rp 240.000" },
    { label: "📈 Untung Tambahan: Kemitraan cair 350rb", text: "Dapat untung keuntungan tambahan kemitraan warung Rp 350.500" },
    { label: "🍳 Belanja Stok: Beli beras & sayur 180rb", text: "Kulakan beras premium & bumbu sayur pasar mikro Rp 180.000" },
    { label: "⚡ Operasional: Bayar gas melon & listrik 50rb", text: "Biaya bayar tabung gas elpiji & token kassa Rp 50.000" },
    { label: "⚠️ Kerugian: Piring pecah & makanan basi 35k", text: "Rugi piring pecah & sisa masakan basi senilai 35k" },
    { label: "💸 Pribadi: Ambil kas jajan mainan anak 15rb", text: "Pengeluaran pribadi ambil kas toko buat jajan anak Rp 15.000" }
  ];

  const toggleGuide = () => {
    const nextState = !showGuide;
    setShowGuide(nextState);
    if (typeof window !== "undefined") {
      localStorage.setItem("wargafinance_show_guide_v1", String(nextState));
    }
  };

  const nextGuide = () => {
    setGuideStep((prev) => (prev + 1) % 5);
  };

  const prevGuide = () => {
    setGuideStep((prev) => (prev - 1 + 5) % 5);
  };

  // Set initial welcome greeting once state is hydrated
  useEffect(() => {
    if (user && messages.length === 0) {
      const now = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      setMessages([
        {
          sender: "ai",
          text: `Halo pak/bu **${user.ownerName}**! Selamat datang kembali di workspace digital **${user.shopName}**.\n\nSilakan ketikkan pemasukan jualan atau pengeluaran operasional Anda di bawah ini menggunakan kalimat santai biasa. Saya akan membukukannya gratis secara otomatis!`,
          time: now
        }
      ]);
    }
  }, [user, messages]);

  // Handle auto-scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const handleSubmit = async (textToSend: string) => {
    const textClean = textToSend.trim();
    if (!textClean) return;

    setErrorBanner("");
    const nowStamp = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

    // Appends user's input
    setMessages((prev) => [...prev, { sender: "user", text: textClean, time: nowStamp }]);
    setUserInput("");
    setIsTyping(true);

    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: textClean, history: [] })
      });

      if (!resp.ok) {
        throw new Error("Gagal memperoleh respons dari server asisten.");
      }

      const data = await resp.json();

      const aiStamp = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

      if (data.nominal && data.nominal > 0) {
        // Commits to the global bookkeeping store in background
        const commitTx = addTransaction(data.deskripsi, data.nominal, data.tipe, data.kategori, data.tanggal);
        
        setMessages((prev) => [
          ...prev, 
          { 
            sender: "ai", 
            text: data.reply, 
            time: aiStamp,
            txDetails: {
              deskripsi: data.deskripsi,
              nominal: data.nominal,
              tipe: data.tipe,
              kategori: data.kategori
            }
          }
        ]);
      } else {
        // Responses normally without transactions
        setMessages((prev) => [
          ...prev, 
          { 
            sender: "ai", 
            text: data.reply || "Saya paham maksud Anda, namun deskripsi nominal kas tidak terdeteksi lengkap. Tolong sebutkan harga rupiahnya!", 
            time: aiStamp 
          }
        ]);
      }

    } catch (err: any) {
      console.error(err);
      setErrorBanner("Sambungan asisten AI terputus. Menggunakan pemilahan offline otomatis.");
      
      // Offline fallback processing
      const offlineParsed = simulateOfflineParser(textClean);
      const commitTx = addTransaction(offlineParsed.deskripsi, offlineParsed.nominal, offlineParsed.tipe, offlineParsed.kategori, offlineParsed.tanggal);
      
      const aiStamp = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      setMessages((prev) => [
        ...prev, 
        { 
          sender: "ai", 
          text: offlineParsed.reply, 
          time: aiStamp,
          txDetails: offlineParsed
        }
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  // Simplistic offline parser backup to avoid crashes
  const simulateOfflineParser = (text: string) => {
    const rawNum = text.replace(/[\.,]/g, "").match(/\d+/g);
    let num = 0;
    if (rawNum && rawNum.length > 0) {
      num = parseInt(rawNum[0]);
      if (text.toLowerCase().includes("ribu") || text.toLowerCase().includes("rb")) {
        num = num * 1000;
      } else if (text.toLowerCase().includes("juta") || text.toLowerCase().includes("jt")) {
        num = num * 1000000;
      }
    }
    
    const tipe: "pemasukan" | "pengeluaran" = 
      text.toLowerCase().includes("beli") || 
      text.toLowerCase().includes("belanja") || 
      text.toLowerCase().includes("bayar") || 
      text.toLowerCase().includes("pengeluaran")
        ? "pengeluaran" 
        : "pemasukan";

    let tanggal = new Date().toISOString().split("T")[0];
    const normalized = text.toLowerCase();
    if (normalized.includes("kemarin lusa")) {
      tanggal = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    } else if (normalized.includes("kemarin")) {
      tanggal = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    } else if (normalized.includes("2 hari lalu") || normalized.includes("2 hari yang lalu")) {
      tanggal = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    }

    const labelNominal = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(num);

    return {
      deskripsi: text,
      nominal: num,
      tipe,
      kategori: tipe === "pemasukan" ? "penjualan" : "bahan_baku",
      tanggal,
      reply: `💵 [Pemilahan Cepat Offline]: Transaksi senilai *${labelNominal}* terdeteksi sebagai *${tipe}* kategori *${tipe === "pemasukan" ? "penjualan" : "bahan baku"}*. Record sudah masuk kas!`
    };
  };

  return (
    <div id="chat-interface-root" className="flex-1 flex flex-col h-full bg-slate-950 overflow-hidden relative">
      
      {/* Background wallpaper container for WhatsApp look */}
      <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-15 pointer-events-none"></div>

      {/* Warning banner of connection resets */}
      {errorBanner && (
        <div className="bg-amber-950/40 border-b border-amber-500/10 px-4 py-2 text-[11px] text-amber-300 flex items-center justify-between z-10">
          <span className="flex items-center gap-1.5 font-medium">
            <AlertCircle className="h-4 w-4 text-amber-500" />
            {errorBanner}
          </span>
          <button onClick={() => setErrorBanner("")} className="text-amber-500 hover:text-white font-bold font-mono">✕</button>
        </div>
      )}

      {/* MESSAGES CONSOLE SCROLL COMPONENT */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 z-10">
        
        {/* Interactive guidance/tutorial widget for Indonesian SMEs */}
        <AnimatePresence>
          {showGuide ? (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg mx-auto p-4.5 space-y-4 shadow-xl overflow-hidden relative"
            >
              <div className="flex items-center justify-between border-b border-slate-850 pb-2.5">
                <span className="text-[10px] text-teal-400 font-extrabold uppercase tracking-wider flex items-center gap-1.5 animate-pulse">
                  <Sparkles className="h-3.5 w-3.5" />
                  PANDUAN MEMULAI WARGAFINANCE ({guideStep + 1}/5)
                </span>
                <button 
                  onClick={toggleGuide}
                  title="Tutup Panduan"
                  className="text-xs text-slate-500 hover:text-white font-mono hover:bg-slate-800 h-5 w-5 rounded flex items-center justify-center transition-colors cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Step Material */}
              <div className="min-h-[75px] flex items-start gap-3.5">
                <div className="h-10 w-10 shrink-0 rounded-xl bg-teal-950/60 border border-teal-800/40 font-mono font-black text-teal-400 text-sm flex items-center justify-center">
                  0{guideStep + 1}
                </div>
                <div className="space-y-1 text-xs text-left">
                  {guideStep === 0 && (
                    <>
                      <h4 className="font-extrabold text-white text-xs">Langkah 1: Atur Target Keuntungan Harian 🎯</h4>
                      <p className="text-slate-400 leading-relaxed font-sans mt-0.5">
                        Buka tab <strong>&quot;Analitik Holistik&quot;</strong> di atas. Di kolom target, ketik batas keuntungan bersih harian warung Anda (misal: <code>350000</code>), lalu klik <strong>Ubah</strong>. Target ini adalah kunci pembobot kesuksesan dagangan harian Anda!
                      </p>
                    </>
                  )}
                  {guideStep === 1 && (
                    <>
                      <h4 className="font-extrabold text-white text-xs">Langkah 2: Menuturkan Pemasukan (Ketik &quot;terjual&quot; / &quot;laku&quot;) 💵</h4>
                      <p className="text-slate-400 leading-relaxed font-sans mt-0.5">
                        Setiap kali barang jualan laku, laporkan lewat obrolan biasa. Gunakan kata kunci bernada jualan seperti <strong>terjual</strong>, <strong>laku</strong>, atau <strong>dapat</strong>. Contoh: <code>&quot;mie ayam laku 10 porsi 150 ribu kemarin&quot;</code>. Sistem mendeteksinya sebagai <strong>Pemasukan</strong> jualan!
                      </p>
                    </>
                  )}
                  {guideStep === 2 && (
                    <>
                      <h4 className="font-extrabold text-white text-xs">Langkah 3: Menuturkan Biaya (Ketik &quot;beli&quot; / &quot;kulakan&quot;) 🛒</h4>
                      <p className="text-slate-400 leading-relaxed font-sans mt-0.5">
                        Setiap kali kasir mengeluarkan uang jualan, gunakan kata kunci berkaitan beban modal seperti <strong>beli</strong>, <strong>belanja</strong>, <strong>kulakan</strong>, atau <strong>bayar</strong>. Contoh: <code>&quot;beli tabung gas elpiji jualan 22 ribu&quot;</code>. Sistem mendeteksinya langsung sebagai <strong>Pengeluaran</strong> warung!
                      </p>
                    </>
                  )}
                  {guideStep === 3 && (
                    <>
                      <h4 className="font-extrabold text-white text-xs">Langkah 4: Mengisi Semua Kategori Di Analitik Holistik 📊</h4>
                      <p className="text-slate-400 leading-relaxed font-sans mt-0.5">
                        Halaman <strong>&quot;Analitik Holistik&quot;</strong> sanggup memilah semua pilar data usaha: <strong>Bahan Baku (kulakan)</strong>, <strong>Operasional (sewa/token)</strong>, dan yang terpenting: <strong>Pribadi (Prive)</strong>. Hindari kebocoran mengambil kas jualan untuk jajan mainan anak tanpa dicatat!
                      </p>
                    </>
                  )}
                  {guideStep === 4 && (
                    <>
                      <h4 className="font-extrabold text-white text-xs">Langkah 5: Pantau Grafik Historis & Sesi Data Aman 🔒</h4>
                      <p className="text-slate-400 leading-relaxed font-sans mt-0.5">
                        Seluruh rekor tersimpan aman & terlindungi 100% di memori offline peramban HP/perangkat Anda. Gunakan bagan visual dan penunjuk **History Harian** terpadu untuk mendeteksi dini kebocoran keuangan sebelum modal usaha jualan Anda tergerus habis!
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* Progress Steps Indicators & Navigation Buttons */}
              <div className="flex items-center justify-between pt-1 border-t border-slate-850">
                <div className="flex gap-1">
                  {[0, 1, 2, 3, 4].map((step) => (
                    <button
                      key={step}
                      onClick={() => setGuideStep(step)}
                      className={`h-1.5 rounded-full transition-all ${
                        step === guideStep ? "w-4 bg-teal-400" : "w-1.5 bg-slate-800"
                      }`}
                      title={`Langkah ${step + 1}`}
                    />
                  ))}
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={prevGuide}
                    className="text-[10px] font-bold text-slate-400 hover:text-white px-2 py-1 bg-slate-950 rounded border border-slate-800 hover:bg-slate-850 transition-all cursor-pointer"
                  >
                    Sebelumnya
                  </button>
                  <button 
                    onClick={nextGuide}
                    className="text-[10px] font-bold text-teal-400 hover:text-white px-2.5 py-1 bg-teal-950 border border-teal-900 rounded hover:bg-teal-900 transition-all cursor-pointer"
                  >
                    {guideStep === 4 ? "Mulai Ulang" : "Berikutnya"}
                  </button>
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="max-w-lg mx-auto flex justify-center">
              <button 
                onClick={toggleGuide}
                className="inline-flex items-center gap-1.5 bg-slate-900/40 hover:bg-slate-900 border border-slate-850 px-3.5 py-1.5 rounded-full text-[11px] text-teal-400 hover:text-white transition-all cursor-pointer"
              >
                <Sparkles className="h-3 w-3 animate-bounce" />
                <span>💡 Tampilkan Panduan Pengguna WargaFinance</span>
              </button>
            </div>
          )}
        </AnimatePresence>

        {/* MESSAGES LIST ITERATION */}
        {messages.map((m, idx) => {
          const isAI = m.sender === "ai";
          return (
            <div
              key={idx}
              className={`flex ${isAI ? "justify-start" : "justify-end"} items-end space-x-2`}
            >
              {isAI && (
                <div className="h-7 w-7 rounded-lg bg-emerald-700 font-mono text-white text-[10px] flex items-center justify-center font-bold shadow shrink-0">
                  WF
                </div>
              )}
              
              <div
                className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-4 py-3 relative border shadow ${
                  isAI
                    ? "bg-slate-900 border-slate-850 text-slate-200 rounded-tl-none"
                    : "bg-emerald-700 border-emerald-600 text-white rounded-tr-none"
                }`}
              >
                {/* Message text block parsed for formatting */}
                <span className="text-xs font-sans text-slate-100 whitespace-pre-wrap leading-relaxed inline-block">
                  {renderMarkdown(m.text)}
                </span>

                {/* Sub-card of transaction extracted details */}
                {m.txDetails && m.txDetails.nominal > 0 && (
                  <div className="mt-2.5 p-2 bg-slate-950/40 border border-white/5 rounded-xl space-y-1.5 text-[10px] font-sans text-slate-300">
                    <div className="flex justify-between items-center text-white font-extrabold pb-1 border-b border-white/5">
                      <span>✓ TERUKUR DI JURNAL KAS</span>
                      <span className={`px-2 py-0.5 rounded border ${m.txDetails.tipe === "pemasukan" ? "bg-emerald-950/30 text-emerald-400 border-emerald-900/40" : "bg-red-950/30 text-red-400 border-red-900/40"}`}>
                        {m.txDetails.tipe === "pemasukan" ? "Uang Masuk" : "Uang Keluar"}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-slate-500 uppercase font-black font-mono block">Deskripsi:</span>
                        <span className="truncate block font-semibold text-white">{m.txDetails.deskripsi}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 uppercase font-black font-mono block">Target Nominal:</span>
                        <span className="truncate block font-extrabold text-emerald-350">
                          {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(m.txDetails.nominal)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Micro time stamp */}
                <span className={`text-[8px] mt-1.5 block text-right font-mono ${isAI ? "text-slate-500" : "text-emerald-300"}`}>
                  {m.time}
                </span>
              </div>
            </div>
          );
        })}

        {/* LOADING TYPING STATE */}
        {isTyping && (
          <div className="flex justify-start items-center space-x-2">
            <div className="h-7 w-7 rounded-lg bg-emerald-700 font-mono text-white text-[10px] flex items-center justify-center font-bold shadow">
              WF
            </div>
            <div className="bg-slate-900 border border-slate-850 rounded-2xl px-4 py-2.5 rounded-tl-none">
              <div className="flex space-x-1 items-center h-4">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-450 animate-bounce" style={{ animationDelay: "0ms" }}></span>
                <span className="h-1.5 w-1.5 rounded-full bg-slate-455 animate-bounce" style={{ animationDelay: "150ms" }}></span>
                <span className="h-1.5 w-1.5 rounded-full bg-slate-460 animate-bounce" style={{ animationDelay: "300ms" }}></span>
              </div>
            </div>
          </div>
        )}

        <div ref={chatEndRef}></div>
      </div>

      {/* LOWER NAVIGATION CONTROL AREA: SHORTCUTS & INPUT BOX */}
      <div className="bg-gradient-to-t from-slate-950 via-slate-950 to-slate-900 border-t border-slate-850 p-4.5 space-y-3.5 z-10 shrink-0">
        
        {/* FAST CHEAT-SHEET SUGGESTIONS SELECTION ROW */}
        <div className="space-y-1.5">
          <div className="flex items-center space-x-1.5 text-[9px] font-extrabold uppercase text-slate-500 tracking-wider">
            <Sparkles className="h-3 w-3 text-emerald-400" />
            <span>Rekam Cepat Template Pilihan:</span>
          </div>

          <div className="flex overflow-x-auto gap-2 pb-1 scrollbar-thin scrollbar-thumb-slate-800">
            {TEMPLATE_SUGGESTIONS.map((sc, scIdx) => (
              <button
                key={scIdx}
                onClick={() => handleSubmit(sc.text)}
                className="whitespace-nowrap bg-slate-900/50 hover:bg-slate-900 border border-slate-850 hover:border-slate-750 text-slate-350 hover:text-white rounded-xl px-3.5 py-2 text-[11px] transition-colors cursor-pointer"
                disabled={isTyping}
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        {/* INPUT CHAT FORM FOR REAL KEYING */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit(userInput);
          }}
          className="flex items-center space-x-2.5"
        >
          <input
            type="text"
            placeholder="Contoh: Laku katering 30 porsi dapet 450 ribu..."
            value={userInput}
            onChange={(e) => setUserInput(e.target.value)}
            className="flex-1 bg-slate-900 border border-slate-800 focus:border-emerald-500 hover:border-slate-700 text-xs text-white placeholder-slate-650 rounded-2xl px-4 py-3.5 focus:outline-none transition-colors"
            disabled={isTyping}
          />
          <button
            type="submit"
            className={`h-11 w-11 shrink-0 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] rounded-2xl text-white flex items-center justify-center transition-all cursor-pointer shadow-lg shadow-emerald-950/30 ${
              !userInput.trim() || isTyping ? "opacity-40 cursor-not-allowed bg-slate-800" : ""
            }`}
            disabled={!userInput.trim() || isTyping}
          >
            <Send className="h-4.5 w-4.5 fill-white text-white" />
          </button>
        </form>

      </div>

    </div>
  );
}
