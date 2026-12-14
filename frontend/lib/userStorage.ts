// Per-account localStorage keying.
// Ledger, target and chat history live under keys suffixed with the account
// email, so two accounts on one device never see each other's data and logging
// out never has to touch (or reset) anything.

export const DEMO_EMAIL = "budi@wargafinance.com";

export type UserDataSlot = "transactions" | "target_laba" | "chat" | "quizzes" | "learning_days";

export function userKey(email: string, slot: UserDataSlot): string {
  return `wargafinance_${slot}::${email.trim().toLowerCase()}`;
}

export function isDemoAccount(email: string | null | undefined): boolean {
  return !!email && email.trim().toLowerCase() === DEMO_EMAIL;
}

// Pre per-account keys (single shared ledger for every account)
export const LEGACY_TRANSACTIONS_KEY = "wargafinance_transactions";
export const LEGACY_TARGET_KEY = "wargafinance_target_laba";
export const MIGRATION_FLAG_KEY = "wargafinance_per_user_v1";

export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * One-time move of the old shared ledger/target into the demo account, so
 * existing data survives the switch to per-account keys. Never overwrites a
 * per-account value that already exists. Returns true when it ran.
 */
export function migrateLegacyData(storage: KeyValueStorage): boolean {
  if (storage.getItem(MIGRATION_FLAG_KEY)) return false;

  const legacyTx = storage.getItem(LEGACY_TRANSACTIONS_KEY);
  const legacyTarget = storage.getItem(LEGACY_TARGET_KEY);
  const demoTxKey = userKey(DEMO_EMAIL, "transactions");
  const demoTargetKey = userKey(DEMO_EMAIL, "target_laba");

  if (legacyTx !== null && storage.getItem(demoTxKey) === null) {
    storage.setItem(demoTxKey, legacyTx);
  }
  if (legacyTarget !== null && storage.getItem(demoTargetKey) === null) {
    storage.setItem(demoTargetKey, legacyTarget);
  }
  storage.removeItem(LEGACY_TRANSACTIONS_KEY);
  storage.removeItem(LEGACY_TARGET_KEY);
  storage.setItem(MIGRATION_FLAG_KEY, "1");
  return true;
}

export function readJSON<T>(storage: KeyValueStorage, key: string, fallback: T): T {
  const raw = storage.getItem(key);
  if (raw === null) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
