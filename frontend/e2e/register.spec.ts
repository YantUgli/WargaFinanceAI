import { test, expect } from "@playwright/test";
import { saveDailyTarget } from "./helpers";

test.skip(!process.env.NEXT_PUBLIC_SUPABASE_URL, "Requires NEXT_PUBLIC_SUPABASE_URL");

test("register as pemilik, set daily target, logout, and login", async ({ page }) => {
  const email = `e2e-pemilik-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;
  await page.goto("/register");

  await expect(page.getByRole("radio", { name: /Saya pemilik usaha/i })).toBeChecked();
  await page.getByLabel("Email Pemilik").fill(email);
  await page.getByLabel(/^Password/).fill("rahasia123");
  await page.getByLabel("Nama Pemilik").fill("Sari Pemilik");
  await page.getByLabel("Nama Warung").fill("Warung Sari");
  await page.getByRole("button", { name: "Daftar Sekarang" }).click();

  await expect(page.getByRole("tab", { name: "Catat", selected: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Halo pak/bu Sari Pemilik!")).toBeVisible();
  await expect(page.getByText(/target untung bersih harian/)).toBeVisible();

  await saveDailyTarget(page, "350000");
  await expect(page.getByLabel("Target untung harian (Rp)")).toHaveCount(0);

  const hasAccountsList = await page.evaluate(() => localStorage.getItem("wargafinance_accounts") !== null);
  expect(hasAccountsList).toBe(false);

  // Logout via ProfileMenu
  await page.getByRole("button", { name: /Profil/ }).click();
  await page.getByRole("button", { name: "Keluar akun" }).click();
  await page.getByRole("button", { name: "Keluar", exact: true }).click();
  await expect(page.getByRole("link", { name: "Masuk", exact: true })).toBeVisible({ timeout: 15_000 });

  // Login again
  await page.goto("/login");
  await page.getByLabel("Email Terdaftar").fill(email);
  await page.getByLabel("Password").fill("rahasia123");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();

  await expect(page.getByRole("tab", { name: "Catat", selected: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("Halo pak/bu Sari Pemilik!")).toBeVisible();
});

test("register as pendamping lands on /pendamping, redirects from /, logs out, and logs back in", async ({ page }) => {
  const email = `e2e-pendamping-${Date.now()}-${Math.random().toString(36).slice(2, 7)}@example.com`;
  await page.goto("/register");

  await page.getByRole("radio", { name: /Saya pendamping usaha/i }).check();
  await expect(page.getByLabel("Nama Warung")).toHaveCount(0);
  await expect(page.getByLabel("Jenis usaha")).toHaveCount(0);

  await page.getByLabel("Email Pendamping").fill(email);
  await page.getByLabel(/^Password/).fill("rahasia123");
  await page.getByLabel("Nama Lengkap").fill("Budi Pendamping");
  await page.getByRole("button", { name: "Daftar Sekarang" }).click();

  await expect(page).toHaveURL(/\/pendamping$/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Laporan untuk Pendamping" })).toBeVisible();
  await expect(page.getByText("Budi Pendamping").filter({ visible: true })).toBeVisible();
  await expect(page.getByText("Belum ada laporan yang dibagikan")).toBeVisible();

  // Pendamping hitting / is redirected to /pendamping
  await page.goto("/");
  await expect(page).toHaveURL(/\/pendamping$/, { timeout: 15_000 });

  // Logout returns to landing and /pendamping redirects to /login when logged out
  await page.getByRole("button", { name: "Keluar", exact: true }).click();
  await expect(page.getByRole("link", { name: "Masuk", exact: true })).toBeVisible({ timeout: 15_000 });

  await page.goto("/pendamping");
  await expect(page).toHaveURL(/\/login$/, { timeout: 15_000 });

  // Login as pendamping returns to /pendamping
  await page.getByLabel("Email Terdaftar").fill(email);
  await page.getByLabel("Password").fill("rahasia123");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();

  await expect(page).toHaveURL(/\/pendamping$/, { timeout: 15_000 });
  await expect(page.getByText("Budi Pendamping").filter({ visible: true })).toBeVisible();
});
