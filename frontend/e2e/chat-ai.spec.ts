import { test, expect } from "@playwright/test";
import { openTab, registerFreshAccount, saveDailyTarget, sendChat } from "./helpers";

test("an AI-parsed entry is saved at once, shows in Buku Kas, and Batalkan takes it back", async ({ page }) => {
  // Pretend Gemini answered: source "ai" means high confidence, so no draft
  await page.route("**/api/chat", async (route) => {
    await route.fulfill({
      json: {
        deskripsi: "Penjualan 12 porsi",
        nominal: 240000,
        tipe: "pemasukan",
        kategori: "penjualan",
        reply: "Siap, penjualan 12 porsi Rp 240.000 sudah dicatat.",
        source: "ai",
      },
    });
  });

  await registerFreshAccount(page);
  await saveDailyTarget(page);

  await sendChat(page, "laku 12 porsi 240rb");
  await expect(page.getByText("Siap, penjualan 12 porsi Rp 240.000 sudah dicatat.")).toBeVisible();
  await expect(page.getByText("Tercatat di buku kas")).toBeVisible();
  await expect(page.getByText("Belum disimpan, cek dulu")).toHaveCount(0);

  // Buku Kas: today's sales and the history row
  await openTab(page, "Buku Kas");
  const sales = page.getByText("Total Penjualan").locator("xpath=ancestor::div[1]");
  await expect(sales).toContainText("240.000");
  await page.getByRole("tab", { name: "Riwayat harian" }).click();
  await expect(page.getByText("Penjualan 12 porsi")).toBeVisible();

  // Back in Catat, undo from the chat bubble
  await openTab(page, "Catat");
  await page.getByRole("button", { name: "Batalkan" }).click();
  await expect(page.getByText("Dibatalkan, tidak masuk buku kas")).toBeVisible();

  // The totals went back to zero
  await openTab(page, "Buku Kas");
  await expect(page.getByText("Total Penjualan").locator("xpath=ancestor::div[1]")).not.toContainText("240.000");
  await page.getByRole("tab", { name: "Riwayat harian" }).click();
  await expect(page.getByText(/^Belum ada transaksi/)).toBeVisible();

  // Urungkan in the chat bubble brings it back
  await openTab(page, "Catat");
  await page.getByRole("button", { name: "Urungkan" }).click();
  await expect(page.getByText("Tercatat di buku kas")).toBeVisible();
  await openTab(page, "Buku Kas");
  await expect(page.getByText("Total Penjualan").locator("xpath=ancestor::div[1]")).toContainText("240.000");
});
