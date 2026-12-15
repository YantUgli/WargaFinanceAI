"use client";

import { useState, useEffect } from "react";
import { LedgerEntry, normalizeEntry } from "@/lib/ledger";
import type { DraftReason } from "@/lib/confidence";
import { userKey, isDemoAccount, migrateLegacyData, readJSON } from "@/lib/userStorage";
import { localISODate, shiftDays } from "@/lib/period";

export type Transaction = LedgerEntry;

export interface User {
  ownerName: string;
  shopName: string;
  category: string;
  email: string;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  time: string;
  /** Snapshot of the transaction this reply recorded (kept for undo) */
  tx?: Transaction;
  /**
   * "recorded": in the ledger. "cancelled": owner pressed Batalkan.
   * "draft": low-confidence result waiting for Simpan, NOT in the ledger yet.
   * "discarded": a draft the owner chose not to save.
   */
  txStatus?: "recorded" | "cancelled" | "draft" | "discarded";
  /** Why a draft needs a check (only set while txStatus is "draft") */
  draftReason?: DraftReason;
}

const DEFAULT_TARGET = 350000; // Standard daily net target Rp 350,000
const CHAT_HISTORY_LIMIT = 200;

// Reactive pub-sub global state engine
let globalState = {
  user: null as User | null,
  isHydrated: false,
  transactions: [] as Transaction[],
  targetLaba: DEFAULT_TARGET,
  /** False until the owner has set (or confirmed) a daily target for this account */
  targetIsSet: false,
  chatMessages: [] as ChatMessage[],
  chatPending: false,
};

const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function newId(prefix: string) {
  return prefix + Math.random().toString(36).substring(2, 11);
}

// Session-level keys (shared by every account on this device)
function persistSession() {
  if (typeof window === "undefined") return;
  localStorage.setItem("wargafinance_user", JSON.stringify(globalState.user));
}

// Account-level keys: only ever written for the signed-in account
function persistLedger() {
  if (typeof window === "undefined" || !globalState.user) return;
  const email = globalState.user.email;
  localStorage.setItem(userKey(email, "transactions"), JSON.stringify(globalState.transactions));
  // The target is only stored once the owner has set it, so a missing key
  // keeps meaning "not set yet" (the chat then asks for it)
  if (globalState.targetIsSet) {
    localStorage.setItem(userKey(email, "target_laba"), String(globalState.targetLaba));
  }
}

function persistChat() {
  if (typeof window === "undefined" || !globalState.user) return;
  globalState.chatMessages = globalState.chatMessages.slice(-CHAT_HISTORY_LIMIT);
  localStorage.setItem(userKey(globalState.user.email, "chat"), JSON.stringify(globalState.chatMessages));
}

// Realistic starting records for the demo account only
function buildDemoSeed(): Transaction[] {
  const today = localISODate();
  const day = (offset: number) => shiftDays(today, -offset);
  return [
    { id: "tx-init-1", deskripsi: "Beli minyak goreng & bahan dapur ayam", nominal: 220000, tipe: "pengeluaran", kategori: "bahan_baku", tanggal: day(0) },
    { id: "tx-init-2", deskripsi: "Pemasukan jualan 25 porsi ayam geprek", nominal: 500000, tipe: "pemasukan", kategori: "penjualan", tanggal: day(0) },
    { id: "tx-init-3", deskripsi: "Sewa tempat / gerobak harian", nominal: 50000, tipe: "pengeluaran", kategori: "operasional", tanggal: day(0) },
    // Yesterday
    { id: "tx-init-4", deskripsi: "Pemasukan jualan nasi goreng & teh es", nominal: 420000, tipe: "pemasukan", kategori: "penjualan", tanggal: day(1) },
    { id: "tx-init-5", deskripsi: "Beli daging ayam & telur ayam di pasar", nominal: 180000, tipe: "pengeluaran", kategori: "bahan_baku", tanggal: day(1) },
    // 2 Days ago
    { id: "tx-init-6", deskripsi: "Komisi kemitraan warung es jeruk", nominal: 120000, tipe: "pemasukan", kategori: "lain_lain", tanggal: day(2) },
    { id: "tx-init-7", deskripsi: "Bayar pulsa kassa listrik operasional", nominal: 35000, tipe: "pengeluaran", kategori: "operasional", tanggal: day(2) },
  ];
}

// Loads ledger, target and chat for one account into memory
function loadUserData(email: string) {
  const txKey = userKey(email, "transactions");
  if (localStorage.getItem(txKey) === null) {
    // First visit of this account: demo gets sample data, everyone else starts empty
    globalState.transactions = isDemoAccount(email) ? buildDemoSeed() : [];
    localStorage.setItem(txKey, JSON.stringify(globalState.transactions));
    // The demo account also starts with an example target
    const demoTargetKey = userKey(email, "target_laba");
    if (isDemoAccount(email) && localStorage.getItem(demoTargetKey) === null) {
      localStorage.setItem(demoTargetKey, String(DEFAULT_TARGET));
    }
  } else {
    const saved = readJSON<Transaction[]>(localStorage, txKey, []);
    globalState.transactions = Array.isArray(saved) ? saved.map(normalizeEntry) : [];
  }
  const rawTarget = localStorage.getItem(userKey(email, "target_laba"));
  const savedTarget = Number(rawTarget);
  const validTarget = rawTarget !== null && Number.isFinite(savedTarget) && savedTarget > 0;
  globalState.targetLaba = validTarget ? savedTarget : DEFAULT_TARGET;
  globalState.targetIsSet = validTarget;
  const savedChat = readJSON<ChatMessage[]>(localStorage, userKey(email, "chat"), []);
  globalState.chatMessages = Array.isArray(savedChat) ? savedChat : [];
  globalState.chatPending = false;
}

function clearUserDataInMemory() {
  globalState.transactions = [];
  globalState.targetLaba = DEFAULT_TARGET;
  globalState.targetIsSet = false;
  globalState.chatMessages = [];
  globalState.chatPending = false;
}

/** Email of the signed-in account, readable from async callbacks */
export function getActiveEmail(): string | null {
  return globalState.user?.email ?? null;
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

        // Move the old shared ledger into the demo account (runs once)
        migrateLegacyData(localStorage);

        globalState.user = readJSON<User | null>(localStorage, "wargafinance_user", null);
        if (globalState.user?.email) {
          loadUserData(globalState.user.email);
        } else {
          globalState.user = null;
          clearUserDataInMemory();
        }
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
      loadUserData(email);
      persistSession();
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
      loadUserData(found.email);
      persistSession();
      emit();
      return { success: true };
    } catch (e) {
      return { success: false, error: "Gagal memproses masuk." };
    }
  };

  // Ends the session only. Ledger, target and chat stay stored under the account.
  const logoutUser = () => {
    globalState.user = null;
    clearUserDataInMemory();
    persistSession();
    emit();
  };

  const setTargetLaba = (val: number) => {
    globalState.targetLaba = val;
    globalState.targetIsSet = true;
    persistLedger();
    emit();
  };

  // Builds a record without storing it (used for drafts that are not in the ledger yet)
  const buildTransaction = (deskripsi: string, nominal: number, tipe: "pemasukan" | "pengeluaran", kategori: string, tanggal?: string): Transaction => ({
    id: newId("tx-"),
    deskripsi,
    nominal,
    tipe,
    kategori,
    tanggal: tanggal || localISODate()
  });

  const addTransaction = (deskripsi: string, nominal: number, tipe: "pemasukan" | "pengeluaran", kategori: string, tanggal?: string) => {
    const newTx = buildTransaction(deskripsi, nominal, tipe, kategori, tanggal);
    globalState.transactions = [newTx, ...globalState.transactions];
    persistLedger();
    emit();
    return newTx;
  };

  // Returns the removed record and its position so callers can offer undo
  const deleteTransaction = (id: string) => {
    const index = globalState.transactions.findIndex((t) => t.id === id);
    if (index === -1) return null;
    const removed = globalState.transactions[index];
    globalState.transactions = globalState.transactions.filter((t) => t.id !== id);
    persistLedger();
    emit();
    return { tx: removed, index };
  };

  const restoreTransaction = (tx: Transaction, index = 0) => {
    if (globalState.transactions.some((t) => t.id === tx.id)) return;
    const next = [...globalState.transactions];
    next.splice(Math.max(0, Math.min(index, next.length)), 0, tx);
    globalState.transactions = next;
    persistLedger();
    emit();
  };

  const updateTransaction = (id: string, patch: Partial<Omit<Transaction, "id">>) => {
    const current = globalState.transactions.find((t) => t.id === id);
    if (!current) return null;
    const updated: Transaction = { ...current, ...patch, id };
    globalState.transactions = globalState.transactions.map((t) => (t.id === id ? updated : t));
    // Keep receipts in the chat in sync with the corrected record
    globalState.chatMessages = globalState.chatMessages.map((m) => (m.tx?.id === id ? { ...m, tx: updated } : m));
    persistLedger();
    persistChat();
    emit();
    return updated;
  };

  // Simpan on a draft: puts it in the ledger (with the owner's edits, if any)
  const confirmDraft = (messageId: string, patch: Partial<Omit<Transaction, "id">> = {}) => {
    const msg = globalState.chatMessages.find((m) => m.id === messageId);
    if (!msg?.tx || msg.txStatus !== "draft") return null;
    const saved: Transaction = { ...msg.tx, ...patch, id: msg.tx.id };
    if (!globalState.transactions.some((t) => t.id === saved.id)) {
      globalState.transactions = [saved, ...globalState.transactions];
    }
    globalState.chatMessages = globalState.chatMessages.map((m) =>
      m.id === messageId ? { ...m, tx: saved, txStatus: "recorded", draftReason: undefined } : m
    );
    persistLedger();
    persistChat();
    emit();
    return saved;
  };

  const appendChatMessage = (msg: Omit<ChatMessage, "id">) => {
    const full: ChatMessage = { ...msg, id: newId("msg-") };
    globalState.chatMessages = [...globalState.chatMessages, full];
    persistChat();
    emit();
    return full.id;
  };

  const updateChatMessage = (id: string, patch: Partial<Omit<ChatMessage, "id">>) => {
    globalState.chatMessages = globalState.chatMessages.map((m) => (m.id === id ? { ...m, ...patch } : m));
    persistChat();
    emit();
  };

  const setChatPending = (pending: boolean) => {
    globalState.chatPending = pending;
    emit();
  };

  return {
    user: globalState.user,
    isHydrated: globalState.isHydrated,
    transactions: globalState.transactions,
    targetLaba: globalState.targetLaba,
    targetIsSet: globalState.targetIsSet,
    chatMessages: globalState.chatMessages,
    chatPending: globalState.chatPending,
    loadData,
    registerUser,
    loginUser,
    logoutUser,
    setTargetLaba,
    addTransaction,
    buildTransaction,
    confirmDraft,
    deleteTransaction,
    restoreTransaction,
    updateTransaction,
    appendChatMessage,
    updateChatMessage,
    setChatPending,
  };
};
