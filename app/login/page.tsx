"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useChatStore } from "../../features/chat/chatStore";
import { Lock, Mail, ArrowLeft, Wallet, Sparkles, ShieldCheck, AlertCircle } from "lucide-react";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const { user, loginUser, isHydrated, loadData } = useChatStore();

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

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-4 sm:p-6 font-sans relative">
      {/* Decorative Blur */}
      <div className="absolute top-1/4 left-1/4 w-[350px] h-[350px] bg-teal-500/10 rounded-full filter blur-[80px] pointer-events-none"></div>

      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 relative z-10 transition-all">
        
        {/* Back navigation */}
        <Link 
          href="/" 
          className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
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
            <h1 className="text-xl font-extrabold tracking-tight text-white">
              Masuk ke WargaFinance <span className="text-teal-400">AI</span>
            </h1>
            <p className="text-xs text-slate-400">
              Urus catatan keuntungan & biaya warung semudah chat WhatsApp.
            </p>
          </div>
        </div>

        {/* Messages */}
        {errorMsg && (
          <div className="p-4 bg-red-950/30 border border-red-500/20 text-red-350 text-xs rounded-xl flex items-start gap-2 max-w-full">
            <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5 text-red-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-4 bg-emerald-950/30 border border-emerald-500/20 text-emerald-350 text-xs rounded-xl flex items-start gap-2 max-w-full">
            <ShieldCheck className="h-4.5 w-4.5 shrink-0 mt-0.5 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-black tracking-widest text-slate-500 block leading-none">Email Terdaftar</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">
                <Mail className="h-4 w-4" />
              </span>
              <input
                type="email"
                placeholder="Contoh: budi@wargafinance.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-xl pl-10 pr-4 py-3 focus:outline-none focus:border-emerald-500 transition-colors"
                required
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] uppercase font-black tracking-widest text-slate-500 block leading-none">Password</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500">
                <Lock className="h-4 w-4" />
              </span>
              <input
                type="password"
                placeholder="Masukkan password..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-xl pl-10 pr-4 py-3 focus:outline-none focus:border-emerald-500 transition-colors"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 hover:opacity-95 text-white font-extrabold text-xs py-3 rounded-xl transition-all hover:scale-[1.01] cursor-pointer shadow-md shadow-emerald-950"
          >
            Masuk Toko Saya 🔒
          </button>
        </form>

        {/* Account Info helper block */}
        <div className="p-3 bg-indigo-950/25 border border-indigo-900/30 rounded-2xl flex items-start gap-2.5 text-[11px] text-indigo-300">
          <Sparkles className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5 animate-pulse" />
          <p className="leading-relaxed">
            Dapat menggunakan akun uji coba: <strong className="text-white">budi@wargafinance.com</strong>, password: <strong className="text-white">pass123</strong> untuk evaluasi cepat!
          </p>
        </div>

        {/* Change Page option Link */}
        <div className="text-center pt-2">
          <span className="text-xs text-slate-500">Belum punya akun? </span>
          <Link href="/register" className="text-xs text-teal-400 hover:text-white font-bold underline transition-colors">
            Daftar GRATIS Disini
          </Link>
        </div>

      </div>
    </div>
  );
}
