import { test, expect } from "@playwright/test";
import { openTab } from "./helpers";

test("landing has no console errors, Coba demo opens seeded workspace, and logout returns to landing", async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(err.message));

  await page.goto("/");
  const cobaDemo = page.getByRole("button", { name: "Coba demo" }).first();
  await expect(cobaDemo).toBeVisible();

  await cobaDemo.click();
  await expect(page.getByRole("tab", { name: "Catat", selected: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Halo pak/bu Budi Prasetyo!")).toBeVisible();
  await expect(page.getByText("Data contoh", { exact: true })).toBeVisible();

  await openTab(page, "Buku Kas");
  await expect(page.getByText("Total Penjualan").locator("xpath=ancestor::div[1]")).toContainText("500.000");

  await page.getByRole("button", { name: /Profil/ }).click();
  await page.getByRole("button", { name: "Keluar akun" }).click();
  await page.getByRole("button", { name: "Keluar", exact: true }).click();

  await expect(page.getByRole("link", { name: "Masuk", exact: true })).toBeVisible({ timeout: 15_000 });
  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});

test("login page offers Coba demo and shows server notice when Supabase is not configured", async ({ page }) => {
  await page.goto("/login");

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    await expect(page.getByText(/Server akun belum disetel/)).toBeVisible();
  }
  await expect(page.getByText("pass123")).toHaveCount(0);

  await page.getByRole("button", { name: "Coba demo" }).click();
  await expect(page.getByRole("tab", { name: "Catat", selected: true })).toBeVisible({ timeout: 15_000 });
});
