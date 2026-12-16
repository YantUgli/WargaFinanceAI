import { test, expect } from "@playwright/test";
import { openTab } from "./helpers";

const hasShareEnv = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.E2E_PEMILIK_EMAIL &&
    process.env.E2E_PEMILIK_PASSWORD &&
    process.env.E2E_PENDAMPING_EMAIL,
);

test.skip(
  !hasShareEnv,
  "Requires NEXT_PUBLIC_SUPABASE_URL, E2E_PEMILIK_EMAIL, E2E_PEMILIK_PASSWORD, and E2E_PENDAMPING_EMAIL",
);

test("pemilik shares a 7-day report, handles unknown pendamping email, and revokes it", async ({ page }) => {
  const pemilikEmail = process.env.E2E_PEMILIK_EMAIL!;
  const pemilikPassword = process.env.E2E_PEMILIK_PASSWORD!;
  const pendampingEmail = process.env.E2E_PENDAMPING_EMAIL!.trim().toLowerCase();
  const missingEmail = `tidak-ada-${Date.now()}@example.com`;
  let createdAndUnrevoked = false;

  try {
    // 1. Log in as pemilik
    await page.goto("/login");
    await page.getByLabel("Email Terdaftar").fill(pemilikEmail);
    await page.getByLabel("Password").fill(pemilikPassword);
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(page.getByRole("tab", { name: "Catat", selected: true })).toBeVisible({ timeout: 15_000 });

    // 2. Open Buku Kas and add two entries manually so the 7-day range is non-empty
    await openTab(page, "Buku Kas");
    await page.getByRole("tab", { name: "Riwayat harian" }).click();

    await page.getByRole("button", { name: "Tambah Transaksi Manual" }).click();
    await page.getByLabel("Deskripsi Transaksi").fill("Jualan ayam E2E");
    await page.getByLabel("Nominal").fill("150000");
    await page.getByLabel("Tipe").selectOption("pemasukan");
    await page.locator("#manual-cat").selectOption("penjualan");
    await page.getByRole("button", { name: "Simpan" }).click();

    await page.getByRole("button", { name: "Tambah Transaksi Manual" }).click();
    await page.getByLabel("Deskripsi Transaksi").fill("Beli gas E2E");
    await page.getByLabel("Nominal").fill("45000");
    await page.getByLabel("Tipe").selectOption("pengeluaran");
    await page.locator("#manual-cat").selectOption("operasional");
    await page.getByRole("button", { name: "Simpan" }).click();

    // 3. Return to Ringkasan and open the share panel
    await page.getByRole("tab", { name: "Ringkasan" }).click();
    await page.getByRole("button", { name: "Bagikan ke pendamping" }).click();

    // 4. Sharing to an unregistered email shows the server not-registered message
    await page.getByLabel("Email pendamping").fill(missingEmail);
    await page.getByRole("button", { name: "7 hari terakhir" }).click();
    await page.getByRole("group", { name: "Berlaku selama" }).getByRole("button", { name: "7 hari", exact: true }).click();
    await expect(page.getByText("Yang akan dikirim")).toBeVisible();
    await expect(page.getByText(/Pendamping hanya bisa membaca/)).toBeVisible();

    await page.getByRole("button", { name: "Bagikan laporan" }).click();
    await expect(page.getByText(/Pendamping dengan email ini belum terdaftar/)).toBeVisible({
      timeout: 15_000,
    });

    // 5. Share "7 hari terakhir" for 7 days with the registered pendamping email
    await page.getByLabel("Email pendamping").fill(pendampingEmail);
    await page.getByRole("button", { name: "7 hari terakhir" }).click();
    await page.getByRole("group", { name: "Berlaku selama" }).getByRole("button", { name: "7 hari", exact: true }).click();
    await page.getByRole("button", { name: "Bagikan laporan" }).click();

    await expect(page.getByText(/Laporan berhasil dibagikan/)).toBeVisible({ timeout: 15_000 });
    createdAndUnrevoked = true;

    // 6. Verify it appears as Aktif in the list, then revoke it and verify "Sudah dicabut"
    const latestRow = page.getByRole("list", { name: "Laporan yang Anda bagikan" }).locator("> li").first();
    await expect(latestRow).toContainText(pendampingEmail, { timeout: 15_000 });
    await expect(latestRow).toContainText(/Aktif sampai /);

    await latestRow.getByRole("button", { name: "Cabut" }).click();
    await latestRow.getByRole("button", { name: "Ya, cabut" }).click();
    await expect(latestRow).toContainText("Sudah dicabut", { timeout: 15_000 });
    await expect(latestRow.getByRole("button", { name: "Cabut" })).toHaveCount(0);
    createdAndUnrevoked = false;
  } finally {
    if (createdAndUnrevoked) {
      const latestRow = page.getByRole("list", { name: "Laporan yang Anda bagikan" }).locator("> li").first();
      const cabutBtn = latestRow.getByRole("button", { name: "Cabut" });
      if ((await cabutBtn.count()) > 0) {
        await cabutBtn.click();
        await latestRow.getByRole("button", { name: "Ya, cabut" }).click();
        await expect(latestRow).toContainText("Sudah dicabut", { timeout: 10_000 });
      }
    }
  }
});
