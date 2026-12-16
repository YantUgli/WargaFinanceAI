import { expect, type Page } from "@playwright/test";

/**
 * Starts local demo mode with an empty ledger and unset target via the
 * test-only `/?demo=empty` entry point, then waits for the Catat tab.
 */
export async function startEmptyDemo(page: Page) {
  await page.goto("/?demo=empty");
  await expect(page.getByRole("tab", { name: "Catat", selected: true })).toBeVisible({ timeout: 15_000 });
}

/** Answers the in-chat daily target question that an empty account sees first. */
export async function saveDailyTarget(page: Page, rupiah = "300000") {
  await page.getByLabel("Target untung harian (Rp)").fill(rupiah);
  await page.getByRole("button", { name: "Simpan target" }).click();
  await expect(page.getByText(/Target harian .* tersimpan/)).toBeVisible();
}

export async function sendChat(page: Page, text: string) {
  await page.getByLabel("Ketik transaksi").fill(text);
  await page.getByRole("button", { name: "Kirim" }).click();
}

export async function openTab(page: Page, name: "Catat" | "Buku Kas" | "Belajar") {
  await page.getByRole("tab", { name, exact: true }).click();
  await expect(page.getByRole("tab", { name, exact: true, selected: true })).toBeVisible();
}
