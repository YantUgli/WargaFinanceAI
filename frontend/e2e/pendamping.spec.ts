import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { computeTotals, type LedgerEntry } from "@/lib/ledger";
import { localISODate } from "@/lib/period";
import type { ReportPayloadV1 } from "@/lib/reports/types";

const hasPendampingEnv = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.E2E_PENDAMPING_EMAIL &&
    process.env.E2E_PENDAMPING_PASSWORD &&
    process.env.E2E_PEMILIK_EMAIL &&
    process.env.E2E_PEMILIK_PASSWORD,
);

test.skip(
  !hasPendampingEnv,
  "Requires NEXT_PUBLIC_SUPABASE_URL, E2E_PENDAMPING_EMAIL, E2E_PENDAMPING_PASSWORD, E2E_PEMILIK_EMAIL, and E2E_PEMILIK_PASSWORD",
);

test("pendamping views shared report read-only, adds note with lesson, and sees revoke after owner updates revoked_at", async ({
  page,
}) => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!publishableKey) {
    throw new Error("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is required when NEXT_PUBLIC_SUPABASE_URL is set");
  }

  const pendampingEmail = process.env.E2E_PENDAMPING_EMAIL!;
  const pendampingPassword = process.env.E2E_PENDAMPING_PASSWORD!;
  const pemilikEmail = process.env.E2E_PEMILIK_EMAIL!;
  const pemilikPassword = process.env.E2E_PEMILIK_PASSWORD!;

  const pemilikClient = createClient(supabaseUrl, publishableKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { error: pemilikSignInErr } = await pemilikClient.auth.signInWithPassword({
    email: pemilikEmail,
    password: pemilikPassword,
  });
  expect(pemilikSignInErr).toBeNull();

  const today = localISODate();
  const runTag = Date.now();
  const shopName = `Warung Uji E2E ${runTag}`;
  const ownerName = "Pemilik Uji E2E";
  const incomeDesc = `Jual nasi uduk E2E ${runTag}`;
  const expenseDesc = `Beli gas melon E2E ${runTag}`;

  const entries: LedgerEntry[] = [
    {
      id: `e2e-in-${runTag}`,
      deskripsi: incomeDesc,
      nominal: 150000,
      tipe: "pemasukan",
      kategori: "penjualan",
      tanggal: today,
    },
    {
      id: `e2e-out-${runTag}`,
      deskripsi: expenseDesc,
      nominal: 22000,
      tipe: "pengeluaran",
      kategori: "operasional",
      tanggal: today,
    },
  ];

  const payload: ReportPayloadV1 = {
    version: 1,
    shopName,
    ownerName,
    range: { start: today, end: today },
    totals: computeTotals(entries),
    entries,
  };

  const { data: createdReport, error: shareErr } = await pemilikClient.rpc("share_report", {
    p_pendamping_email: pendampingEmail,
    p_range_start: today,
    p_range_end: today,
    p_expires_in_days: 7,
    p_payload: payload,
  });

  expect(shareErr).toBeNull();
  const reportId = (createdReport as { id?: string } | null)?.id;
  expect(reportId).toBeTruthy();

  let revoked = false;
  try {
    // 1. Log in as pendamping and see the shared report in the list
    await page.goto("/login");
    await page.getByLabel("Email Terdaftar").fill(pendampingEmail);
    await page.getByLabel("Password").fill(pendampingPassword);
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(page).toHaveURL(/\/pendamping$/, { timeout: 15_000 });

    const reportCard = page
      .getByRole("list", { name: "Daftar laporan yang dibagikan" })
      .locator("> li")
      .filter({ hasText: shopName });
    await expect(reportCard).toBeVisible({ timeout: 15_000 });

    // 2. Open the report and verify read-only content
    await reportCard.getByRole("link", { name: "Baca laporan" }).click();
    await expect(page).toHaveURL(new RegExp(`/pendamping/laporan/${reportId}$`), { timeout: 15_000 });

    await expect(page.getByRole("heading", { name: shopName })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(incomeDesc)).toBeVisible();
    await expect(page.getByText(expenseDesc)).toBeVisible();

    await expect(page.getByRole("button", { name: /ubah|hapus|tambah/i })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /ubah|hapus|tambah/i })).toHaveCount(0);

    // 3. Add a note with a suggested published lesson and see it listed without reload
    const lessonSelect = page.getByLabel("Sarankan materi (opsional)");
    const lessonOptions = lessonSelect.locator("option");
    const optionCount = await lessonOptions.count();
    expect(optionCount).toBeGreaterThan(1);
    const chosenLessonValue = await lessonOptions.nth(1).getAttribute("value");
    const chosenLessonTitle = (await lessonOptions.nth(1).textContent())?.trim() ?? "";
    expect(chosenLessonValue).toBeTruthy();
    await lessonSelect.selectOption(chosenLessonValue!);

    const noteText = `Catatan E2E ${runTag}: pisahkan uang harian dan belanja bahan.`;
    await page.getByLabel("Tulis catatan untuk pemilik").fill(noteText);
    await page.getByRole("button", { name: "Kirim catatan" }).click();

    const notesList = page.getByRole("list", { name: "Daftar catatan pendamping" });
    await expect(notesList.getByText(noteText)).toBeVisible({ timeout: 15_000 });
    if (chosenLessonTitle) {
      await expect(notesList.getByText(`Materi disarankan: ${chosenLessonTitle}`)).toBeVisible();
    }

    // 4. Owner revokes the report; pendamping reload shows revoked message and report disappears from list
    const { error: revokeErr } = await pemilikClient
      .from("shared_reports")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", reportId!);
    expect(revokeErr).toBeNull();
    revoked = true;

    await page.reload();
    await expect(
      page.getByText("Laporan ini sudah dicabut atau sudah lewat masa berlakunya."),
    ).toBeVisible({ timeout: 15_000 });

    await page.getByRole("link", { name: "Kembali ke daftar laporan" }).click();
    await expect(page).toHaveURL(/\/pendamping$/, { timeout: 15_000 });
    await expect(page.getByText(shopName)).toHaveCount(0);
  } finally {
    if (!revoked && reportId) {
      await pemilikClient
        .from("shared_reports")
        .update({ revoked_at: new Date().toISOString() })
        .eq("id", reportId);
    }
    await pemilikClient.auth.signOut();
  }
});

test("pemilik visiting /pendamping is redirected to /", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    await page.goto("/login");
    await page.getByLabel("Email Terdaftar").fill(process.env.E2E_PEMILIK_EMAIL!);
    await page.getByLabel("Password").fill(process.env.E2E_PEMILIK_PASSWORD!);
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(page.getByRole("tab", { name: "Catat", selected: true })).toBeVisible({ timeout: 15_000 });

    await page.goto("/pendamping");
    await expect(page).toHaveURL(/\/$/, { timeout: 15_000 });
  } finally {
    await context.close();
  }
});

test("admin visiting /pendamping is redirected to /admin", async ({ browser }) => {
  const adminEmail = process.env.E2E_ADMIN_EMAIL;
  const adminPassword = process.env.E2E_ADMIN_PASSWORD;
  test.skip(!adminEmail || !adminPassword, "Requires E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD");

  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    await page.goto("/login");
    await page.getByLabel("Email Terdaftar").fill(adminEmail!);
    await page.getByLabel("Password").fill(adminPassword!);
    await page.getByRole("button", { name: "Masuk", exact: true }).click();
    await expect(page).toHaveURL(/\/admin$/, { timeout: 15_000 });

    await page.goto("/pendamping");
    await expect(page).toHaveURL(/\/admin$/, { timeout: 15_000 });
  } finally {
    await context.close();
  }
});
