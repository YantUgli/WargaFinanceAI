"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useChatStore } from "../../features/chat/chatStore";
import { Lock, Mail, ArrowLeft, Wallet, Sparkles, ShieldCheck, AlertCircle } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const { user, loginUser, isHydrated, loadData, theme } = useChatStore();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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

    const mail = email.trim().toLowerCase();
    const pass = password;

    if (!mail || !pass) {
      setErrorMsg("Harap masukkan email dan password!");
      return;
    }

    const res = loginUser(mail, pass);
    if (res && !res.success) {
      setErrorMsg(res.error || "Login gagal! Periksa kembali email & password.");
    } else {
      setSuccessMsg("Berhasil masuk! Mengalihkan ke Dashboard Toko...");
      setTimeout(() => {
        router.push("/");
      }, 1000);
    }
  };

  const isDark = theme === "dark";

  return (
    <div className={`min-h-screen ${isDark ? "theme-dark bg-slate-950 text-slate-100" : "theme-light bg-slate-50 text-slate-900"} flex flex-col justify-center items-center p-4 sm:p-6 font-sans relative transition-all duration-300`}>
      {/* Decorative Blur */}
      <div className={`absolute top-1/4 left-1/4 w-[350px] h-[350px] ${isDark ? "bg-teal-500/10" : "bg-teal-500/5"} rounded-full filter blur-[80px] pointer-events-none`}></div>

      <div className={`w-full max-w-md ${isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"} border rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 relative z-10 transition-all duration-300`}>
        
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
              Masuk ke WargaFinance <span className="text-teal-500 font-black">AI</span>
            </h1>
            <p className={`text-xs ${isDark ? "text-slate-400" : "text-slate-600"}`}>
              Urus catatan keuntungan & biaya warung semudah chat WhatsApp.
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

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className={`text-[10px] uppercase font-black tracking-widest ${isDark ? "text-slate-500" : "text-slate-400"} block leading-none`}>Email Terdaftar</label>
            <div className="relative">
              <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                <Mail className="h-4 w-4" />
              </span>
              <input
                type="email"
                placeholder="Contoh: budi@wargafinance.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full ${isDark ? "bg-slate-950 border-slate-800 text-white focus:border-emerald-555" : "bg-slate-105 border-slate-300 text-slate-900 focus:border-emerald-600"} border text-xs rounded-xl pl-10 pr-4 py-3 focus:outline-none transition-colors`}
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className={`text-[10px] uppercase font-black tracking-widest ${isDark ? "text-slate-500" : "text-slate-400"} block leading-none`}>Password</label>
            <div className="relative">
              <span className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? "text-slate-500" : "text-slate-400"}`}>
                <Lock className="h-4 w-4" />
              </span>
              <input
                type="password"
                placeholder="Masukkan password..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full ${isDark ? "bg-slate-950 border-slate-800 text-white focus:border-emerald-555" : "bg-slate-105 border-slate-300 text-slate-900 focus:border-emerald-600"} border text-xs rounded-xl pl-10 pr-4 py-3 focus:outline-none transition-colors`}
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:opacity-95 text-white font-extrabold text-xs py-3 rounded-xl transition-all hover:scale-[1.01] cursor-pointer shadow-md shadow-emerald-950/20"
          >
            Masuk Toko Saya 🔒
          </button>
        </form>

        {/* Account Info helper block */}
        <div className={`p-3 ${isDark ? "bg-indigo-950/25 border-indigo-900/30 text-indigo-300" : "bg-indigo-50/70 border-indigo-200/60 text-indigo-800"} border rounded-2xl flex items-start gap-2.5 text-[11px]`}>
          <Sparkles className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5 animate-pulse" />
          <p className="leading-relaxed">
            Dapat menggunakan akun uji coba: <strong className={isDark ? "text-white" : "text-indigo-950"}>budi@wargafinance.com</strong>, password: <strong className={isDark ? "text-white" : "text-indigo-950"}>pass123</strong> untuk evaluasi cepat!
          </p>
        </div>

        {/* Change Page option Link */}
        <div className="text-center pt-2">
          <span className={`text-xs ${isDark ? "text-slate-555" : "text-slate-500"}`}>Belum punya akun? </span>
          <Link href="/register" className="text-xs text-teal-600 hover:text-teal-700 font-bold underline transition-colors">
            Daftar GRATIS Disini
          </Link>
        </div>

      </div>
    </div>
  );
}
