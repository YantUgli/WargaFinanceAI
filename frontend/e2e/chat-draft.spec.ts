import { test, expect } from "@playwright/test";
import { openTab, registerFreshAccount, saveDailyTarget, sendChat } from "./helpers";

// No Gemini key in the e2e server (see playwright.config.ts), so /api/chat
// answers with source "fallback" and every entry arrives as a draft.
test("a fallback entry stays a draft until Simpan; Buang discards another", async ({ page }) => {
  await registerFreshAccount(page);
  await saveDailyTarget(page);

  // First draft: Simpan
  await sendChat(page, "laku 12 porsi 240rb");
  await expect(page.getByText("Belum disimpan, cek dulu")).toBeVisible();
  await expect(page.getByText("Hasil ini dibaca tanpa bantuan asisten")).toBeVisible();

  await openTab(page, "Buku Kas");
  await expect(page.getByText("Total Penjualan").locator("xpath=ancestor::div[1]")).not.toContainText("240.000");
  await page.getByRole("tab", { name: "Riwayat harian" }).click();
  await expect(page.getByText(/^Belum ada transaksi/)).toBeVisible();

  await openTab(page, "Catat");
  await page.getByRole("button", { name: "Simpan", exact: true }).click();
  await expect(page.getByText("Tercatat di buku kas")).toBeVisible();

  await openTab(page, "Buku Kas");
  await expect(page.getByText("Total Penjualan").locator("xpath=ancestor::div[1]")).toContainText("240.000");

  // Second draft: Buang, and it never reaches the ledger
  await openTab(page, "Catat");
  await sendChat(page, "beli gas 45rb");
  await expect(page.getByText("Belum disimpan, cek dulu")).toBeVisible();
  await page.getByRole("button", { name: "Buang" }).click();
  await expect(page.getByText("Tidak disimpan, tidak masuk buku kas")).toBeVisible();

  await openTab(page, "Buku Kas");
  await expect(page.getByText("Total Pengeluaran").locator("xpath=ancestor::div[1]")).not.toContainText("45.000");
  await page.getByRole("tab", { name: "Riwayat harian" }).click();
  await expect(page.getByRole("button", { name: /^Hapus / })).toHaveCount(1);
});
