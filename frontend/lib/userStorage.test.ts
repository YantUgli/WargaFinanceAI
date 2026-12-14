import { describe, expect, it } from "vitest";
import {
  DEMO_EMAIL,
  LEGACY_TARGET_KEY,
  LEGACY_TRANSACTIONS_KEY,
  MIGRATION_FLAG_KEY,
  migrateLegacyData,
  userKey,
  type KeyValueStorage,
} from "./userStorage";

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k)! : null),
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
}

describe("userKey", () => {
  it("scopes keys per account, case-insensitively", () => {
    expect(userKey("Budi@WargaFinance.com", "transactions")).toBe(userKey(DEMO_EMAIL, "transactions"));
    expect(userKey("a@x.id", "chat")).not.toBe(userKey("b@x.id", "chat"));
  });
});

describe("migrateLegacyData", () => {
  it("moves the shared ledger and target to the demo account once", () => {
    const storage = memoryStorage({ [LEGACY_TRANSACTIONS_KEY]: '[{"id":"a"}]', [LEGACY_TARGET_KEY]: "500000" });
    expect(migrateLegacyData(storage)).toBe(true);
    expect(storage.getItem(userKey(DEMO_EMAIL, "transactions"))).toBe('[{"id":"a"}]');
    expect(storage.getItem(userKey(DEMO_EMAIL, "target_laba"))).toBe("500000");
    expect(storage.getItem(LEGACY_TRANSACTIONS_KEY)).toBeNull();
    expect(storage.getItem(MIGRATION_FLAG_KEY)).toBe("1");
    expect(migrateLegacyData(storage)).toBe(false);
  });

  it("never overwrites data already stored for the demo account", () => {
    const storage = memoryStorage({
      [LEGACY_TRANSACTIONS_KEY]: '[{"id":"old"}]',
      [userKey(DEMO_EMAIL, "transactions")]: '[{"id":"new"}]',
    });
    migrateLegacyData(storage);
    expect(storage.getItem(userKey(DEMO_EMAIL, "transactions"))).toBe('[{"id":"new"}]');
  });
});
