"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useChatStore } from "../../features/chat/chatStore";
import AuthLayout, { authInputClass, authLabelClass, authPrimaryButton } from "../../features/auth/AuthLayout";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { homeRouteForRole } from "@/lib/roleRoutes";

export default function LoginPage() {
  const router = useRouter();
  const { user, loginUser, startDemo, isHydrated, loadData } = useChatStore();
  const supabaseConfigured = isSupabaseConfigured();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (isHydrated && user && !user.isDemo) {
      router.replace(homeRouteForRole(user.role));
    }
  }, [isHydrated, user, router]);

  const handleOpenDemo = () => {
    startDemo();
    router.push("/");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");

    if (!supabaseConfigured) {
      setErrorMsg("Server akun belum disiapkan. Gunakan tombol Coba demo di bawah.");
      return;
    }

    const mail = email.trim().toLowerCase();
    if (!mail || !password) {
      setErrorMsg("Harap masukkan email dan password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await loginUser(mail, password);
      if (!res.success) {
        setErrorMsg(res.error);
        return;
      }
      if (res.user) {
        setSuccessMsg("Berhasil masuk! Mengalihkan ke halaman Anda...");
        router.replace(homeRouteForRole(res.user.role));
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout title="Masuk ke WargaFinance AI" subtitle="Urus catatan keuntungan & biaya warung semudah chat WhatsApp.">
      <div className="flex flex-col gap-6">
        {!supabaseConfigured && (
          <div role="status" className="rounded-sheet bg-surface-raised px-4 py-3 text-base text-ink">
            Server akun belum disetel. Anda tetap bisa mencoba aplikasi lewat mode demo lokal di bawah.
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <div>
            <label htmlFor="login-email" className={authLabelClass}>
              Email Terdaftar
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="Contoh: sari@gmail.com"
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

          <button type="submit" disabled={submitting} className={`${authPrimaryButton} disabled:opacity-60`}>
            {submitting ? "Memproses..." : "Masuk"}
          </button>
        </form>

        <div className="flex flex-col gap-3 rounded-sheet bg-surface-raised p-4">
          <p className="text-base text-ink">
            Ingin mencoba dulu tanpa daftar? Buka mode demo dengan data contoh warung.
          </p>
          <button
            type="button"
            onClick={handleOpenDemo}
            className="h-12 w-full rounded-control border-[1.5px] border-accent-catat bg-surface-raised px-4 text-base font-semibold text-accent-catat hover:bg-accent-catat-tint"
          >
            Coba demo
          </button>
        </div>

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
