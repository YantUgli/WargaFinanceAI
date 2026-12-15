import { expect, type Page } from "@playwright/test";

let counter = 0;

/** Registers a fresh account (unique email per call) and waits for the Catat tab. */
export async function registerFreshAccount(page: Page) {
  const email = `e2e-${Date.now()}-${counter++}-${Math.random().toString(36).slice(2, 7)}@example.com`;
  await page.goto("/register");
  await page.getByLabel("Email Pemilik").fill(email);
  await page.getByLabel(/^Password/).fill("rahasia123");
  await page.getByLabel("Nama Pemilik").fill("Sari Uji");
  await page.getByLabel("Nama Warung").fill("Warung Uji");
  await page.getByRole("button", { name: "Amankan Akun Toko Saya" }).click();
  await expect(page.getByRole("tab", { name: "Catat", selected: true })).toBeVisible({ timeout: 15_000 });
  return { email };
}

/** Answers the in-chat daily target question that every new account sees first. */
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
