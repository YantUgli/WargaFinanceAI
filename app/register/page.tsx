"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useChatStore } from "../../features/chat/chatStore";
import { Lock, Mail, ArrowLeft, Wallet, Sparkles, User, Store, ShieldCheck, AlertCircle, Briefcase } from "lucide-react";
import Link from "next/link";

export default function RegisterPage() {
  const router = useRouter();
  const { user, registerUser, isHydrated, loadData, theme } = useChatStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [shopName, setShopName] = useState("");
  const [category, setCategory] = useState("Makanan & Minuman (Kuliner)");

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (isHydrated && user) {
      router.push("/");
    }
  }, [isHydrated, user, router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    const mail = email.trim();
    const pass = password;
    const name = ownerName.trim();
    const shop = shopName.trim();

    if (!mail || !pass || !name || !shop) {
      setErrorMsg("Semua kolom isian wajib diisi!");
      return;
    }

    if (pass.length < 6) {
      setErrorMsg("Password minimal harus terdiri dari 6 karakter!");
      return;
    }

    const res = registerUser(mail, pass, name, shop, category);
    if (res && !res.success) {
      setErrorMsg(res.error || "Pendaftaran gagal! Periksa input Anda.");
    } else {
      setSuccessMsg("Pendaftaran Sukses! Mengalihkan ke Dashboard Toko Anda...");
      setTimeout(() => {
        router.push("/");
      }, 1000);
    }
  };

  const isDark = theme === "dark";

  return (
    <div className={`min-h-screen ${isDark ? "theme-dark bg-slate-950 text-slate-100" : "theme-light bg-slate-50 text-slate-900"} flex flex-col justify-center items-center p-4 sm:p-6 font-sans relative transition-all duration-300`}>
      {/* Decorative Blur */}
      <div className={`absolute bottom-1/4 right-1/4 w-[350px] h-[350px] ${isDark ? "bg-emerald-500/10" : "bg-emerald-500/5"} rounded-full filter blur-[80px] pointer-events-none`}></div>

      <div className={`w-full max-w-md ${isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"} border rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 relative z-10 transition-all duration-300`}>
        
        {/* Back navigation */}
        <Link 
          href="/" 
          className={`inline-flex items-center gap-1.5 text-xs ${isDark ? "text-slate-400 hover:text-white" : "text-slate-500 hover:text-slate-800"} transition-colors`}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Beranda</span>
        </Link>

        {/* Logo and Titles */}
        <div className="space-y-2 text-center">
          <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-650 to-teal-500 text-white shadow-lg shadow-emerald-900/30 mx-auto">
            <Wallet className="h-5.5 w-5.5" />
          </div>
          <div className="space-y-1">
            <h1 className={`text-xl font-extrabold tracking-tight ${isDark ? "text-white" : "text-slate-900"}`}>
              Daftar WargaFinance <span className="text-teal-500 font-black">AI</span>
            </h1>
            <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Mulai pembukuan praktis & ikuti materi kurikulum digital gratis.
            </p>
          </div>
        </div>

        {/* Messages */}
        {errorMsg && (
          <div className={`p-4 ${isDark ? "bg-red-950/30 border-red-500/20 text-red-350" : "bg-red-100 border-red-300 text-red-800"} border text-xs rounded-xl flex items-start gap-2 max-w-full`}>
            <AlertCircle className={`h-4.5 w-4.5 shrink-0 mt-0.5 ${isDark ? "text-red-400" : "text-red-650"}`} />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className={`p-4 ${isDark ? "bg-emerald-950/30 border-emerald-500/20 text-emerald-350" : "bg-emerald-100 border-emerald-300 text-emerald-850"} border text-xs rounded-xl flex items-start gap-2 max-w-full`}>
            <ShieldCheck className={`h-4.5 w-4.5 shrink-0 mt-0.5 ${isDark ? "text-emerald-400" : "text-emerald-650"}`} />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Register Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="space-y-1">
            <label className={`text-[10px] uppercase font-black tracking-widest ${isDark ? "text-slate-500" : "text-slate-400"} block leading-none`}>Email Pemilik</label>
            <div className="relative">
              <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                <Mail className="h-4 w-4" />
              </span>
              <input
                type="email"
                placeholder="Contoh: budi@wargafinance.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full ${isDark ? "bg-slate-950 border-slate-800 text-white focus:border-emerald-555" : "bg-slate-105 border-slate-300 text-slate-900 focus:border-emerald-600"} border text-xs rounded-xl pl-10 pr-4 py-2.5 focus:outline-none transition-colors`}
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className={`text-[10px] uppercase font-black tracking-widest ${isDark ? "text-slate-500" : "text-slate-400"} block leading-none`}>Password (Min. 6 Karakter)</label>
            <div className="relative">
              <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                <Lock className="h-4 w-4" />
              </span>
              <input
                type="password"
                placeholder="Buat sandi pengaman..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full ${isDark ? "bg-slate-950 border-slate-800 text-white focus:border-emerald-555" : "bg-slate-105 border-slate-300 text-slate-900 focus:border-emerald-600"} border text-xs rounded-xl pl-10 pr-4 py-2.5 focus:outline-none transition-colors`}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className={`text-[10px] uppercase font-black tracking-widest ${isDark ? "text-slate-500" : "text-slate-400"} block leading-none`}>Nama Pemilik</label>
              <div className="relative">
                <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                  <User className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  placeholder="Budi Prasetyo"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className={`w-full ${isDark ? "bg-slate-950 border-slate-800 text-white focus:border-emerald-555" : "bg-slate-105 border-slate-300 text-slate-900 focus:border-emerald-600"} border text-xs rounded-xl pl-10 pr-4 py-2.5 focus:outline-none transition-colors`}
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className={`text-[10px] uppercase font-black tracking-widest ${isDark ? "text-slate-500" : "text-slate-400"} block leading-none`}>Nama Warung</label>
              <div className="relative">
                <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                  <Store className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  placeholder="Geprek Berkah"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  className={`w-full ${isDark ? "bg-slate-950 border-slate-800 text-white focus:border-emerald-555" : "bg-slate-105 border-slate-300 text-slate-900 focus:border-emerald-600"} border text-xs rounded-xl pl-10 pr-4 py-2.5 focus:outline-none transition-colors`}
                  required
                />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className={`text-[10px] uppercase font-black tracking-widest ${isDark ? "text-slate-500" : "text-slate-400"} block leading-none`}>Kategori Bisnis</label>
            <div className="relative">
              <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                <Briefcase className="h-4 w-4" />
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={`w-full ${isDark ? "bg-slate-950 border-slate-800 text-slate-300 focus:border-emerald-555" : "bg-slate-105 border-slate-300 text-slate-900 focus:border-emerald-600"} border text-xs rounded-xl pl-10 pr-4 py-2.5 cursor-pointer focus:outline-none transition-colors appearance-none`}
              >
                <option value="Makanan & Minuman (Kuliner)">Makanan & Minuman (Kuliner)</option>
                <option value="Toko Ritel & Kelontong">Toko Ritel & Kelontong</option>
                <option value="Jasa Mikro (Laundry/Jahit)">Jasa Mikro (Laundry/Jahit)</option>
                <option value="Lainnya/Kreatif Nusantara">Lainnya/Kreatif Nusantara</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:opacity-95 text-white font-extrabold text-xs py-3 rounded-xl transition-all hover:scale-[1.01] cursor-pointer shadow-md shadow-emerald-950/20"
          >
            Amankan Akun Toko Saya ✨
          </button>
        </form>

        {/* Change Page option Link */}
        <div className="text-center pt-1.5">
          <span className={`text-xs ${isDark ? "text-slate-555" : "text-slate-500"}`}>Sudah terdaftar? </span>
          <Link href="/login" className="text-xs text-teal-600 hover:text-teal-700 font-bold underline transition-colors">
            Masuk Sesi Sekarang
          </Link>
        </div>

      </div>
    </div>
  );
}
