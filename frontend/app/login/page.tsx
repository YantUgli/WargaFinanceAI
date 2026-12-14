"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useChatStore } from "../../features/chat/chatStore";
import AuthLayout, { authInputClass, authLabelClass, authPrimaryButton } from "../../features/auth/AuthLayout";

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
    if (!mail || !password) {
      setErrorMsg("Harap masukkan email dan password!");
      return;
    }

    const res = loginUser(mail, password);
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
    <AuthLayout title="Masuk ke WargaFinance AI" subtitle="Urus catatan keuntungan & biaya warung semudah chat WhatsApp.">
      <div className="flex flex-col gap-6">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div>
            <label htmlFor="login-email" className={authLabelClass}>
              Email Terdaftar
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="Contoh: budi@wargafinance.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={errorMsg ? true : undefined}
              aria-describedby={errorMsg ? "login-error" : undefined}
              className={authInputClass}
              required
            />
          </div>
          <div>
            <label htmlFor="login-password" className={authLabelClass}>
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              placeholder="Masukkan password..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={errorMsg ? true : undefined}
              aria-describedby={errorMsg ? "login-error" : undefined}
              className={authInputClass}
              required
            />
          </div>

          {errorMsg && (
            <p id="login-error" role="alert" className="rounded-control bg-expense-tint px-4 py-3 text-base text-expense">
              {errorMsg}
            </p>
          )}
          {successMsg && (
            <p role="status" className="rounded-control bg-income-tint px-4 py-3 text-base text-income">
              {successMsg}
            </p>
          )}

          <button type="submit" className={authPrimaryButton}>
            Masuk Toko Saya
          </button>
        </form>

        <p className="rounded-sheet bg-surface-raised px-4 py-3 text-base text-ink">
          Dapat menggunakan akun uji coba: <strong className="font-bold">budi@wargafinance.com</strong>, password:{" "}
          <strong className="font-bold">pass123</strong> untuk evaluasi cepat!
        </p>

        <p className="text-center text-base text-ink-muted">
          Belum punya akun?{" "}
          <Link href="/register" className="font-bold text-accent-catat underline underline-offset-4 hover:text-accent-catat-deep">
            Daftar GRATIS Disini
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
