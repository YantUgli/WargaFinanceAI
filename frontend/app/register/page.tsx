"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useChatStore } from "../../features/chat/chatStore";
import AuthLayout, { authInputClass, authLabelClass, authPrimaryButton } from "../../features/auth/AuthLayout";

export default function RegisterPage() {
  const router = useRouter();
  const { user, registerUser, isHydrated, loadData } = useChatStore();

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
    const name = ownerName.trim();
    const shop = shopName.trim();

    if (!mail || !password || !name || !shop) {
      setErrorMsg("Semua kolom isian wajib diisi!");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Password minimal harus terdiri dari 6 karakter!");
      return;
    }

    const res = registerUser(mail, password, name, shop, category);
    if (res && !res.success) {
      setErrorMsg(res.error || "Pendaftaran gagal! Periksa input Anda.");
    } else {
      setSuccessMsg("Pendaftaran Sukses! Mengalihkan ke Dashboard Toko Anda...");
      setTimeout(() => {
        router.push("/");
      }, 1000);
    }
  };

  const describedBy = errorMsg ? "register-error" : undefined;

  return (
    <AuthLayout title="Daftar WargaFinance AI" subtitle="Mulai pembukuan praktis & ikuti materi kurikulum digital gratis.">
      <div className="flex flex-col gap-6">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div>
            <label htmlFor="reg-email" className={authLabelClass}>
              Email Pemilik
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder="Contoh: budi@wargafinance.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-describedby={describedBy}
              className={authInputClass}
              required
            />
          </div>
          <div>
            <label htmlFor="reg-password" className={authLabelClass}>
              Password (Min. 6 Karakter)
            </label>
            <input
              id="reg-password"
              type="password"
              autoComplete="new-password"
              minLength={6}
              placeholder="Buat sandi pengaman..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-describedby={describedBy}
              className={authInputClass}
              required
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-owner" className={authLabelClass}>
                Nama Pemilik
              </label>
              <input
                id="reg-owner"
                type="text"
                autoComplete="name"
                placeholder="Budi Prasetyo"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className={authInputClass}
                required
              />
            </div>
            <div>
              <label htmlFor="reg-shop" className={authLabelClass}>
                Nama Warung
              </label>
              <input
                id="reg-shop"
                type="text"
                autoComplete="organization"
                placeholder="Geprek Berkah"
                value={shopName}
                onChange={(e) => setShopName(e.target.value)}
                className={authInputClass}
                required
              />
            </div>
          </div>
          <div>
            <label htmlFor="reg-category" className={authLabelClass}>
              Kategori Bisnis
            </label>
            <select id="reg-category" value={category} onChange={(e) => setCategory(e.target.value)} className={authInputClass}>
              <option value="Makanan & Minuman (Kuliner)">Makanan & Minuman (Kuliner)</option>
              <option value="Toko Ritel & Kelontong">Toko Ritel & Kelontong</option>
              <option value="Jasa Mikro (Laundry/Jahit)">Jasa Mikro (Laundry/Jahit)</option>
              <option value="Lainnya/Kreatif Nusantara">Lainnya/Kreatif Nusantara</option>
            </select>
          </div>

          {errorMsg && (
            <p id="register-error" role="alert" className="rounded-control bg-expense-tint px-4 py-3 text-base text-expense">
              {errorMsg}
            </p>
          )}
          {successMsg && (
            <p role="status" className="rounded-control bg-income-tint px-4 py-3 text-base text-income">
              {successMsg}
            </p>
          )}

          <button type="submit" className={authPrimaryButton}>
            Amankan Akun Toko Saya
          </button>
        </form>

        <p className="text-center text-base text-ink-muted">
          Sudah terdaftar?{" "}
          <Link href="/login" className="font-bold text-accent-catat underline underline-offset-4 hover:text-accent-catat-deep">
            Masuk Sesi Sekarang
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
