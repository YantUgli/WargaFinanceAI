"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useChatStore } from "../../features/chat/chatStore";
import AuthLayout, { authInputClass, authLabelClass, authPrimaryButton } from "../../features/auth/AuthLayout";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { homeRouteForRole } from "@/lib/roleRoutes";

type SignupRole = "pemilik" | "pendamping";

export default function RegisterPage() {
  const router = useRouter();
  const { user, registerUser, startDemo, isHydrated, loadData } = useChatStore();
  const supabaseConfigured = isSupabaseConfigured();

  const [role, setRole] = useState<SignupRole>("pemilik");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [shopName, setShopName] = useState("");
  const [category, setCategory] = useState("Makanan & Minuman (Kuliner)");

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

    const mail = email.trim();
    const name = ownerName.trim();
    const shop = shopName.trim();

    if (!mail || !password || !name || (role === "pemilik" && !shop)) {
      setErrorMsg("Semua kolom isian wajib diisi.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Password minimal harus terdiri dari 6 karakter.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await registerUser({
        email: mail,
        password,
        role,
        ownerName: name,
        shopName: role === "pemilik" ? shop : undefined,
        category: role === "pemilik" ? category : undefined,
      });

      if (!res.success) {
        setErrorMsg(res.error);
        return;
      }

      if (res.needsEmailConfirmation) {
        setSuccessMsg("Pendaftaran berhasil! Periksa kotak masuk email Anda untuk konfirmasi sebelum masuk.");
        return;
      }

      if (res.user) {
        setSuccessMsg("Pendaftaran sukses! Mengalihkan ke halaman Anda...");
        router.replace(homeRouteForRole(res.user.role));
        router.refresh();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const describedBy = errorMsg ? "register-error" : undefined;

  return (
    <AuthLayout title="Daftar WargaFinance AI" subtitle="Mulai pembukuan praktis & ikuti materi kurikulum digital gratis.">
      <div className="flex flex-col gap-6">
        {!supabaseConfigured && (
          <div role="status" className="flex flex-col gap-3 rounded-sheet bg-surface-raised p-4 text-base text-ink">
            <p>Server akun belum disetel. Anda tetap bisa mencoba aplikasi lewat mode demo lokal.</p>
            <button
              type="button"
              onClick={handleOpenDemo}
              className="h-12 w-full rounded-control border-[1.5px] border-accent-catat bg-surface-raised px-4 text-base font-semibold text-accent-catat hover:bg-accent-catat-tint"
            >
              Coba demo
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <fieldset className="flex flex-col gap-2.5">
            <legend className={authLabelClass}>Pilih peran Anda</legend>
            <label
              className={`flex min-h-12 items-start gap-3 rounded-control border-[1.5px] p-3.5 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                role === "pemilik"
                  ? "border-accent-catat bg-accent-catat-tint"
                  : "border-line-strong bg-surface-raised hover:border-accent-catat"
              }`}
            >
              <input
                type="radio"
                name="role"
                value="pemilik"
                checked={role === "pemilik"}
                onChange={() => setRole("pemilik")}
                className="mt-1 h-5 w-5 shrink-0 accent-[var(--color-accent-catat)]"
              />
              <span className="flex flex-col">
                <span className="text-base font-bold text-ink">Saya pemilik usaha</span>
                <span className="text-sm text-ink-muted">
                  Catat jualan, belanja, dan untung harian warung Anda sendiri.
                </span>
              </span>
            </label>
            <label
              className={`flex min-h-12 items-start gap-3 rounded-control border-[1.5px] p-3.5 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink ${
                role === "pendamping"
                  ? "border-accent-catat bg-accent-catat-tint"
                  : "border-line-strong bg-surface-raised hover:border-accent-catat"
              }`}
            >
              <input
                type="radio"
                name="role"
                value="pendamping"
                checked={role === "pendamping"}
                onChange={() => setRole("pendamping")}
                className="mt-1 h-5 w-5 shrink-0 accent-[var(--color-accent-catat)]"
              />
              <span className="flex flex-col">
                <span className="text-base font-bold text-ink">Saya pendamping usaha</span>
                <span className="text-sm text-ink-muted">
                  Lihat laporan yang dibagikan pemilik usaha dan beri catatan pendampingan.
                </span>
              </span>
            </label>
          </fieldset>

          <div>
            <label htmlFor="reg-email" className={authLabelClass}>
              {role === "pemilik" ? "Email Pemilik" : "Email Pendamping"}
            </label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder="Contoh: sari@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={errorMsg ? true : undefined}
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
              aria-invalid={errorMsg ? true : undefined}
              aria-describedby={describedBy}
              className={authInputClass}
              required
            />
          </div>

          {role === "pemilik" ? (
            <>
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
                    aria-invalid={errorMsg ? true : undefined}
                    aria-describedby={describedBy}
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
                    aria-invalid={errorMsg ? true : undefined}
                    aria-describedby={describedBy}
                    className={authInputClass}
                    required
                  />
                </div>
              </div>
              <div>
                <label htmlFor="reg-category" className={authLabelClass}>
                  Jenis usaha
                </label>
                <select id="reg-category" value={category} onChange={(e) => setCategory(e.target.value)} className={authInputClass}>
                  <option value="Makanan & Minuman (Kuliner)">Makanan &amp; Minuman (Kuliner)</option>
                  <option value="Toko Ritel & Kelontong">Toko Ritel &amp; Kelontong</option>
                  <option value="Jasa Mikro (Laundry/Jahit)">Jasa Mikro (Laundry/Jahit)</option>
                  <option value="Lainnya/Kreatif Nusantara">Lainnya/Kreatif Nusantara</option>
                </select>
              </div>
            </>
          ) : (
            <div>
              <label htmlFor="reg-owner" className={authLabelClass}>
                Nama Lengkap
              </label>
              <input
                id="reg-owner"
                type="text"
                autoComplete="name"
                placeholder="Siti Rahayu"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                aria-invalid={errorMsg ? true : undefined}
                aria-describedby={describedBy}
                className={authInputClass}
                required
              />
            </div>
          )}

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

          <button type="submit" disabled={submitting} className={`${authPrimaryButton} disabled:opacity-60`}>
            {submitting ? "Mendaftarkan..." : "Daftar Sekarang"}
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
