"use client";

import { useState, useEffect } from "react";

export interface Transaction {
  id: string;
  deskripsi: string;
  nominal: number;
  tipe: "pemasukan" | "pengeluaran";
  kategori: string;
  tanggal: string;
}

export interface User {
  ownerName: string;
  shopName: string;
  category: string;
  email: string;
}

// Reactive pub-sub global state engine
let globalState = {
  user: null as User | null,
  isHydrated: false,
  transactions: [] as Transaction[],
  targetLaba: 350000, // Standard daily net target Rp 350,000
  theme: "dark" as "dark" | "light",
};

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

// Function to save key parts of state to localStorage
function saveToLocalStorage() {
  if (typeof window !== "undefined") {
    localStorage.setItem("wargafinance_user", JSON.stringify(globalState.user));
    localStorage.setItem("wargafinance_transactions", JSON.stringify(globalState.transactions));
    localStorage.setItem("wargafinance_target_laba", String(globalState.targetLaba));
    localStorage.setItem("wargafinance_theme", globalState.theme);
  }
}

export const useChatStore = () => {
  const [, setTick] = useState(0);

  useEffect(() => {
    const handleChange = () => setTick((t) => t + 1);
    listeners.add(handleChange);
    return () => {
      listeners.delete(handleChange);
    };
  }, []);

  const loadData = () => {
    if (typeof window !== "undefined" && !globalState.isHydrated) {
      try {
        const savedUser = localStorage.getItem("wargafinance_user");
        const savedTrans = localStorage.getItem("wargafinance_transactions");
        const savedTarget = localStorage.getItem("wargafinance_target_laba");

        // Initialize mock accounts if none exist
        const accountsJson = localStorage.getItem("wargafinance_accounts");
        if (!accountsJson) {
          const defaultAccounts = [
            {
              email: "budi@wargafinance.com",
              password: "pass123",
              ownerName: "Budi Prasetyo",
              shopName: "Ayam Geprek Berkah",
              category: "Makanan & Minuman (Kuliner)"
            }
          ];
          localStorage.setItem("wargafinance_accounts", JSON.stringify(defaultAccounts));
        }

        const savedTheme = localStorage.getItem("wargafinance_theme");
        globalState.theme = (savedTheme === "light" ? "light" : "dark") as "dark" | "light";

        globalState.user = savedUser ? JSON.parse(savedUser) : null;
        globalState.transactions = savedTrans ? JSON.parse(savedTrans) : [
          // Prepopulate realistic starting records across multiple days for gorgeous grouping
          {
            id: "tx-init-1",
            deskripsi: "Beli minyak goreng & bahan dapur ayam",
            nominal: 220000,
            tipe: "pengeluaran",
            kategori: "bahan_baku",
            tanggal: new Date().toISOString().split("T")[0]
          },
          {
            id: "tx-init-2",
            deskripsi: "Pemasukan jualan 25 porsi ayam geprek",
            nominal: 500000,
            tipe: "pemasukan",
            kategori: "penjualan",
            tanggal: new Date().toISOString().split("T")[0]
          },
          {
            id: "tx-init-3",
            deskripsi: "Sewa tempat / gerobak harian",
            nominal: 50000,
            tipe: "pengeluaran",
            kategori: "operasional",
            tanggal: new Date().toISOString().split("T")[0]
          },
          // Yesterday
          {
            id: "tx-init-4",
            deskripsi: "Pemasukan jualan nasi goreng & teh es",
            nominal: 420000,
            tipe: "pemasukan",
            kategori: "penjualan",
            tanggal: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split("T")[0]
          },
          {
            id: "tx-init-5",
            deskripsi: "Beli daging ayam & telur ayam di pasar",
            nominal: 180000,
            tipe: "pengeluaran",
            kategori: "bahan_baku",
            tanggal: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split("T")[0]
          },
          // 2 Days ago
          {
            id: "tx-init-6",
            deskripsi: "Komisi kemitraan warung es jeruk",
            nominal: 120000,
            tipe: "pemasukan",
            kategori: "lain_lain",
            tanggal: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
          },
          {
            id: "tx-init-7",
            deskripsi: "Bayar pulsa kassa listrik operasional",
            nominal: 35000,
            tipe: "pengeluaran",
            kategori: "operasional",
            tanggal: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split("T")[0]
          }
        ];
        globalState.targetLaba = savedTarget ? Number(savedTarget) : 350000;
      } catch (e) {
        console.error("Hydration of lock state failed", e);
      }
      globalState.isHydrated = true;
      emit();
    }
  };

  const registerUser = (
    email: string,
    password: string,
    ownerName: string,
    shopName: string,
    category = "Makanan & Minuman (Kuliner)"
  ) => {
    if (typeof window === "undefined") return { success: false, error: "Runtime error" };
    try {
      const accountsJson = localStorage.getItem("wargafinance_accounts") || "[]";
      const accounts = JSON.parse(accountsJson);

      const emailExists = accounts.some((acc: any) => acc.email.toLowerCase() === email.toLowerCase());
      if (emailExists) {
        return { success: false, error: "Email sudah terdaftar! Gunakan email lain atau silakan Masuk." };
      }

      const newAccount = { email, password, ownerName, shopName, category };
      accounts.push(newAccount);
      localStorage.setItem("wargafinance_accounts", JSON.stringify(accounts));

      globalState.user = { email, ownerName, shopName, category };
      saveToLocalStorage();
      emit();
      return { success: true };
    } catch (e) {
      return { success: false, error: "Gagal menyimpan pendaftaran." };
    }
  };

  const loginUser = (email: string, password: string) => {
    if (typeof window === "undefined") return { success: false, error: "Runtime error" };
    try {
      const accountsJson = localStorage.getItem("wargafinance_accounts") || "[]";
      const accounts = JSON.parse(accountsJson);

      const found = accounts.find(
        (acc: any) => acc.email.toLowerCase() === email.toLowerCase() && acc.password === password
      );

      if (!found) {
        return { success: false, error: "Email atau password salah! Silakan periksa kembali." };
      }

      globalState.user = {
        email: found.email,
        ownerName: found.ownerName,
        shopName: found.shopName,
        category: found.category
      };
      saveToLocalStorage();
      emit();
      return { success: true };
    } catch (e) {
      return { success: false, error: "Gagal memproses masuk." };
    }
  };

  const logoutUser = () => {
    globalState.user = null;
    globalState.transactions = [
      {
        id: "tx-init-1",
        deskripsi: "Beli minyak goreng & bahan dapur ayam",
        nominal: 220000,
        tipe: "pengeluaran",
        kategori: "bahan_baku",
        tanggal: new Date().toISOString().split("T")[0]
      },
      {
        id: "tx-init-2",
        deskripsi: "Keuntungan 25 porsi ayam geprek",
        nominal: 500000,
        tipe: "pemasukan",
        kategori: "penjualan",
        tanggal: new Date().toISOString().split("T")[0]
      }
    ];
    globalState.targetLaba = 350000;
    saveToLocalStorage();
    emit();
  };

  const setTargetLaba = (val: number) => {
    globalState.targetLaba = val;
    saveToLocalStorage();
    emit();
  };

  const addTransaction = (deskripsi: string, nominal: number, tipe: "pemasukan" | "pengeluaran", kategori: string, tanggal?: string) => {
    const newTx: Transaction = {
      id: "tx-" + Math.random().toString(36).substring(2, 11),
      deskripsi,
      nominal,
      tipe,
      kategori,
      tanggal: tanggal || new Date().toISOString().split("T")[0]
    };
    globalState.transactions = [newTx, ...globalState.transactions];
    saveToLocalStorage();
    emit();
    return newTx;
  };

  const deleteTransaction = (id: string) => {
    globalState.transactions = globalState.transactions.filter((t) => t.id !== id);
    saveToLocalStorage();
    emit();
  };

  const toggleTheme = () => {
    globalState.theme = globalState.theme === "dark" ? "light" : "dark";
    saveToLocalStorage();
    emit();
  };

  return {
    user: globalState.user,
    isHydrated: globalState.isHydrated,
    transactions: globalState.transactions,
    targetLaba: globalState.targetLaba,
    theme: globalState.theme,
    toggleTheme,
    loadData,
    registerUser,
    loginUser,
    logoutUser,
    setTargetLaba,
    addTransaction,
    deleteTransaction,
  };
};
