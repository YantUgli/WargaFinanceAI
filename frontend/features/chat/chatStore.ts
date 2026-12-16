"use client";

import { useState, useEffect } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { LedgerEntry, normalizeEntry } from "@/lib/ledger";
import type { DraftReason } from "@/lib/confidence";
import { userKey, DEMO_EMAIL, isDemoAccount, migrateLegacyData, readJSON } from "@/lib/userStorage";
import { localISODate, shiftDays } from "@/lib/period";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { mapSupabaseAuthError } from "@/lib/supabase/authErrors";
import { normalizeRole, type AppRole } from "@/lib/roleRoutes";

export type Transaction = LedgerEntry;
export type UserRole = AppRole;

export interface User {
  ownerName: string;
  shopName: string;
  category: string;
  email: string;
  role: UserRole;
  isDemo: boolean;
}

export interface RegisterInput {
  email: string;
  password: string;
  role: "pemilik" | "pendamping";
  ownerName: string;
  shopName?: string;
  category?: string;
}

export type AuthActionResult =
  | { success: true; user: User; needsEmailConfirmation?: false }
  | { success: true; user?: undefined; needsEmailConfirmation: true }
  | { success: false; error: string };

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
const LEGACY_ACCOUNTS_KEY = "wargafinance_accounts";
const USER_SESSION_KEY = "wargafinance_user";
const DEMO_EMPTY_FLAG_KEY = "wargafinance_demo_empty";
const LEGACY_QUIZ_KEY = "wargafinance_quizzes_completed";

const DEMO_USER: User = {
  ownerName: "Budi Prasetyo",
  shopName: "Ayam Geprek Berkah",
  category: "Makanan & Minuman (Kuliner)",
  email: DEMO_EMAIL,
  role: "pemilik",
  isDemo: true,
};

// Reactive pub-sub global state engine
const globalState = {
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
let hydrationStarted = false;
let sessionEpoch = 0;

function emit() {
  listeners.forEach((l) => l());
}

function newId(prefix: string) {
  return prefix + Math.random().toString(36).substring(2, 11);
}

// Session-level profile summary (no passwords; used for demo persistence and offline fallback)
function persistSession() {
  if (typeof window === "undefined") return;
  if (globalState.user) {
    localStorage.setItem(USER_SESSION_KEY, JSON.stringify(globalState.user));
  } else {
    localStorage.removeItem(USER_SESSION_KEY);
  }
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

// Realistic starting records for local demo mode only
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
function loadUserData(email: string, isDemo: boolean) {
  const txKey = userKey(email, "transactions");
  if (localStorage.getItem(txKey) === null) {
    // First visit: demo gets sample data, everyone else starts empty
    globalState.transactions = isDemo ? buildDemoSeed() : [];
    localStorage.setItem(txKey, JSON.stringify(globalState.transactions));
    // Demo mode also starts with an example target
    const demoTargetKey = userKey(email, "target_laba");
    if (isDemo && localStorage.getItem(demoTargetKey) === null) {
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

function restoreDemoFromStorage(): boolean {
  const saved = readJSON<Partial<User> | null>(localStorage, USER_SESSION_KEY, null);
  if (!saved?.email || (!saved.isDemo && !isDemoAccount(saved.email))) {
    return false;
  }
  if (!globalState.user?.isDemo) {
    globalState.user = {
      ...DEMO_USER,
      ownerName: saved.ownerName || DEMO_USER.ownerName,
      shopName: saved.shopName || DEMO_USER.shopName,
      category: saved.category || DEMO_USER.category,
    };
    loadUserData(DEMO_EMAIL, true);
    persistSession();
  }
  return true;
}

async function resolveUserFromSession(supabase: SupabaseClient, session: Session): Promise<User> {
  const email = (session.user.email ?? "").trim();
  const meta = (session.user.user_metadata ?? {}) as Record<string, unknown>;
  const cached = readJSON<Partial<User> | null>(localStorage, USER_SESSION_KEY, null);
  const cachedMatches =
    Boolean(cached && !cached.isDemo && cached.email && email && cached.email.trim().toLowerCase() === email.toLowerCase());

  let role: UserRole =
    cachedMatches && cached?.role ? normalizeRole(cached.role) : meta.role === "pendamping" ? "pendamping" : "pemilik";
  let ownerName =
    (cachedMatches && cached?.ownerName) ||
    (typeof meta.owner_name === "string" && meta.owner_name.trim()) ||
    email.split("@")[0] ||
    "Pengguna";
  let shopName =
    (cachedMatches ? cached?.shopName : undefined) ??
    (typeof meta.shop_name === "string" ? meta.shop_name : "");
  let category =
    (cachedMatches ? cached?.category : undefined) ??
    (typeof meta.business_category === "string" ? meta.business_category : "");

  try {
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("role, owner_name, shop_name, business_category")
      .eq("id", session.user.id)
      .maybeSingle();

    if (!error && profile) {
      role = normalizeRole(profile.role);
      ownerName = profile.owner_name || ownerName;
      shopName = profile.shop_name ?? "";
      category = profile.business_category ?? "";
    }
  } catch {
    // Offline or unreachable server: keep cached profile or auth metadata
  }

  return {
    ownerName,
    shopName,
    category,
    email,
    role,
    isDemo: false,
  };
}

async function applySupabaseSession(supabase: SupabaseClient, session: Session | null): Promise<User | null> {
  const epoch = sessionEpoch;

  if (!session?.user) {
    if (!restoreDemoFromStorage()) {
      globalState.user = null;
      clearUserDataInMemory();
      localStorage.removeItem(USER_SESSION_KEY);
    }
    globalState.isHydrated = true;
    emit();
    return globalState.user;
  }

  const nextUser = await resolveUserFromSession(supabase, session);
  if (epoch !== sessionEpoch) {
    return null;
  }

  const sameSignedInUser =
    Boolean(globalState.user && !globalState.user.isDemo) &&
    globalState.user!.email.toLowerCase() === nextUser.email.toLowerCase();

  globalState.user = nextUser;
  if (!sameSignedInUser) {
    loadUserData(nextUser.email, false);
  }
  persistSession();
  // Remove legacy local account list + plaintext passwords after Supabase login
  localStorage.removeItem(LEGACY_ACCOUNTS_KEY);
  localStorage.removeItem(DEMO_EMPTY_FLAG_KEY);
  globalState.isHydrated = true;
  emit();
  return nextUser;
}

/**
 * Hydrates auth session (Supabase or local demo) and account data once per client lifecycle.
 */
function loadData() {
  if (typeof window === "undefined" || hydrationStarted) return;
  hydrationStarted = true;

  try {
    migrateLegacyData(localStorage);
  } catch (e) {
    console.error("Legacy data migration failed", e);
  }

  const supabase = getBrowserSupabase();
  if (!supabase) {
    try {
      if (!restoreDemoFromStorage()) {
        globalState.user = null;
        clearUserDataInMemory();
        localStorage.removeItem(USER_SESSION_KEY);
      }
    } catch (e) {
      console.error("Hydration of demo state failed", e);
    }
    globalState.isHydrated = true;
    emit();
    return;
  }

  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT") {
      sessionEpoch++;
      globalState.user = null;
      clearUserDataInMemory();
      localStorage.removeItem(USER_SESSION_KEY);
      globalState.isHydrated = true;
      emit();
      return;
    }
    void applySupabaseSession(supabase, session);
  });

  void supabase.auth
    .getSession()
    .then(({ data }) => applySupabaseSession(supabase, data.session))
    .catch((e) => {
      console.error("Supabase session hydration failed", e);
      void applySupabaseSession(supabase, null);
    });
}

/**
 * Starts local demo mode with sample data (or an empty ledger when options.empty is true for e2e tests).
 */
function startDemo(options?: { empty?: boolean }) {
  if (typeof window === "undefined") return;
  sessionEpoch++;

  if (options?.empty) {
    localStorage.setItem(DEMO_EMPTY_FLAG_KEY, "1");
    localStorage.setItem(userKey(DEMO_EMAIL, "transactions"), "[]");
    localStorage.removeItem(userKey(DEMO_EMAIL, "target_laba"));
    localStorage.removeItem(userKey(DEMO_EMAIL, "chat"));
    localStorage.setItem(userKey(DEMO_EMAIL, "quizzes"), "{}");
    localStorage.removeItem(userKey(DEMO_EMAIL, "learning_days"));
    localStorage.removeItem(LEGACY_QUIZ_KEY);
  } else if (localStorage.getItem(DEMO_EMPTY_FLAG_KEY) === "1") {
    localStorage.removeItem(DEMO_EMPTY_FLAG_KEY);
    localStorage.removeItem(userKey(DEMO_EMAIL, "transactions"));
    localStorage.removeItem(userKey(DEMO_EMAIL, "target_laba"));
    localStorage.removeItem(userKey(DEMO_EMAIL, "chat"));
    localStorage.removeItem(userKey(DEMO_EMAIL, "quizzes"));
    localStorage.removeItem(userKey(DEMO_EMAIL, "learning_days"));
  }

  globalState.user = { ...DEMO_USER };
  loadUserData(DEMO_EMAIL, true);
  persistSession();
  globalState.isHydrated = true;
  emit();
}

async function registerUser({
  email,
  password,
  role,
  ownerName,
  shopName,
  category,
}: RegisterInput): Promise<AuthActionResult> {
  if (typeof window === "undefined") {
    return { success: false, error: "Gagal menyimpan pendaftaran." };
  }

  const supabase = getBrowserSupabase();
  if (!supabase) {
    return {
      success: false,
      error: "Server akun belum disiapkan. Anda tetap bisa mencoba mode demo.",
    };
  }

  try {
    const isPendamping = role === "pendamping";
    const metadata = {
      role,
      owner_name: ownerName.trim(),
      shop_name: isPendamping ? null : shopName?.trim() || null,
      business_category: isPendamping ? null : category?.trim() || null,
    };

    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: metadata,
      },
    });

    if (error) {
      return { success: false, error: mapSupabaseAuthError(error, "register") };
    }

    // Supabase returns an obfuscated user with empty identities if email confirmation is enabled and email exists
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return {
        success: false,
        error: "Email sudah terdaftar. Silakan masuk atau gunakan email lain.",
      };
    }

    if (!data.session) {
      return { success: true, needsEmailConfirmation: true };
    }

    sessionEpoch++;
    const resolvedUser = await applySupabaseSession(supabase, data.session);
    if (!resolvedUser) {
      return { success: false, error: "Gagal memuat profil akun." };
    }
    return { success: true, user: resolvedUser };
  } catch (err) {
    return { success: false, error: mapSupabaseAuthError(err, "register") };
  }
}

async function loginUser(email: string, password: string): Promise<AuthActionResult> {
  if (typeof window === "undefined") {
    return { success: false, error: "Gagal memproses masuk." };
  }

  const supabase = getBrowserSupabase();
  if (!supabase) {
    return {
      success: false,
      error: "Server akun belum disiapkan. Anda tetap bisa mencoba mode demo.",
    };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });

    if (error || !data.session) {
      return { success: false, error: mapSupabaseAuthError(error, "login") };
    }

    sessionEpoch++;
    const resolvedUser = await applySupabaseSession(supabase, data.session);
    if (!resolvedUser) {
      return { success: false, error: "Gagal memuat profil akun." };
    }
    return { success: true, user: resolvedUser };
  } catch (err) {
    return { success: false, error: mapSupabaseAuthError(err, "login") };
  }
}

// Ends the session only. Ledger, target and chat stay stored under the account.
async function logoutUser(): Promise<void> {
  sessionEpoch++;
  const wasDemo = Boolean(globalState.user?.isDemo);

  if (!wasDemo) {
    const supabase = getBrowserSupabase();
    if (supabase) {
      try {
        const { error } = await supabase.auth.signOut();
        if (error) {
          await supabase.auth.signOut({ scope: "local" });
        }
      } catch {
        try {
          await supabase.auth.signOut({ scope: "local" });
        } catch {
          // Proceed with clearing in-memory state when offline
        }
      }
    }
  }

  globalState.user = null;
  clearUserDataInMemory();
  if (typeof window !== "undefined") {
    localStorage.removeItem(USER_SESSION_KEY);
    localStorage.removeItem(DEMO_EMPTY_FLAG_KEY);
  }
  emit();
}

function setTargetLaba(val: number) {
  globalState.targetLaba = val;
  globalState.targetIsSet = true;
  persistLedger();
  emit();
}

// Builds a record without storing it (used for drafts that are not in the ledger yet)
function buildTransaction(
  deskripsi: string,
  nominal: number,
  tipe: "pemasukan" | "pengeluaran",
  kategori: string,
  tanggal?: string
): Transaction {
  return {
    id: newId("tx-"),
    deskripsi,
    nominal,
    tipe,
    kategori,
    tanggal: tanggal || localISODate(),
  };
}

function addTransaction(
  deskripsi: string,
  nominal: number,
  tipe: "pemasukan" | "pengeluaran",
  kategori: string,
  tanggal?: string
) {
  const newTx = buildTransaction(deskripsi, nominal, tipe, kategori, tanggal);
  globalState.transactions = [newTx, ...globalState.transactions];
  persistLedger();
  emit();
  return newTx;
}

// Returns the removed record and its position so callers can offer undo
function deleteTransaction(id: string) {
  const index = globalState.transactions.findIndex((t) => t.id === id);
  if (index === -1) return null;
  const removed = globalState.transactions[index];
  globalState.transactions = globalState.transactions.filter((t) => t.id !== id);
  persistLedger();
  emit();
  return { tx: removed, index };
}

function restoreTransaction(tx: Transaction, index = 0) {
  if (globalState.transactions.some((t) => t.id === tx.id)) return;
  const next = [...globalState.transactions];
  next.splice(Math.max(0, Math.min(index, next.length)), 0, tx);
  globalState.transactions = next;
  persistLedger();
  emit();
}

function updateTransaction(id: string, patch: Partial<Omit<Transaction, "id">>) {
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
}

// Simpan on a draft: puts it in the ledger (with the owner's edits, if any)
function confirmDraft(messageId: string, patch: Partial<Omit<Transaction, "id">> = {}) {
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
}

function appendChatMessage(msg: Omit<ChatMessage, "id">) {
  const full: ChatMessage = { ...msg, id: newId("msg-") };
  globalState.chatMessages = [...globalState.chatMessages, full];
  persistChat();
  emit();
  return full.id;
}

function updateChatMessage(id: string, patch: Partial<Omit<ChatMessage, "id">>) {
  globalState.chatMessages = globalState.chatMessages.map((m) => (m.id === id ? { ...m, ...patch } : m));
  persistChat();
  emit();
}

function setChatPending(pending: boolean) {
  globalState.chatPending = pending;
  emit();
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

  return {
    user: globalState.user,
    isHydrated: globalState.isHydrated,
    transactions: globalState.transactions,
    targetLaba: globalState.targetLaba,
    targetIsSet: globalState.targetIsSet,
    chatMessages: globalState.chatMessages,
    chatPending: globalState.chatPending,
    loadData,
    startDemo,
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
