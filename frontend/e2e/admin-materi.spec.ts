import { test, expect } from "@playwright/test";

const hasAdminEnv = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.E2E_ADMIN_EMAIL &&
    process.env.E2E_ADMIN_PASSWORD,
);

test.skip(
  !hasAdminEnv,
  "Requires NEXT_PUBLIC_SUPABASE_URL, E2E_ADMIN_EMAIL, and E2E_ADMIN_PASSWORD",
);

test("admin creates, checks, publishes, rolls back, verifies on /, and archives a lesson", async ({
  page,
}) => {
  const adminEmail = process.env.E2E_ADMIN_EMAIL!;
  const adminPassword = process.env.E2E_ADMIN_PASSWORD!;
  const slug = `e2e-${Date.now()}`;
  const v1Title = `Materi Uji E2E ${slug}`;
  const v2Title = `Materi Uji E2E Revisi ${slug}`;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  // 1. Log in as admin
  await page.goto("/login");
  await page.getByLabel("Email Terdaftar").fill(adminEmail);
  await page.getByLabel("Password").fill(adminPassword);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/, { timeout: 15_000 });

  // 2. Open /admin/materi via admin home card
  await page.getByRole("link", { name: "Kelola Materi" }).click();
  await expect(page).toHaveURL(/\/admin\/materi$/, { timeout: 15_000 });
  await expect(page.getByRole("heading", { name: "Materi Belajar" })).toBeVisible();

  // 3. Create lesson e2e-<timestamp> without sources or check date
  await page.getByRole("link", { name: "Materi baru" }).click();
  await expect(page).toHaveURL(/\/admin\/materi\/new$/, { timeout: 15_000 });

  await page.getByLabel("Kode alamat materi (ID)").fill(slug);
  await page.getByLabel("Judul materi").fill(v1Title);
  await page.getByLabel("Nama lencana").fill("Lencana Uji");
  await page.getByLabel("Durasi belajar").fill("3 Menit");
  await page.getByLabel("Ringkasan singkat (tampil di daftar pelajaran)").fill("Ringkasan materi uji otomatis.");
  await page.getByLabel("Penjelasan lengkap materi").fill("Penjelasan lengkap materi uji otomatis untuk E2E.");
  await page.getByLabel("Target capaian 1").fill("Memahami alur materi admin.");
  await page.getByLabel("Langkah urutan 1").fill("Membaca bagian uji.");
  await page.getByLabel("Judul bagian 1").fill("Bagian Pertama");
  await page.getByLabel("Pengantar singkat bagian 1").fill("Pengantar singkat bagian pertama.");
  await page.getByLabel("Isi bagian 1").fill("Baris satu materi uji.\n\nBaris dua materi uji.");

  await page.getByLabel("Judul latihan").fill("Latihan Uji");
  await page.getByLabel("Cerita atau petunjuk kasus").fill("Pemilik warung menguji materi baru.");
  await page.getByLabel("Pertanyaan latihan").fill("Pilihan mana yang benar?");
  await page.getByLabel("Teks pilihan A").fill("Pilihan A benar");
  await page.getByLabel("Teks pilihan B").fill("Pilihan B salah");
  await page.getByLabel("Tandai pilihan A sebagai jawaban benar").check();
  await page.getByLabel("Penjelasan jawaban benar").fill("Karena pilihan A memang benar.");
  await page.getByLabel("Catatan perubahan versi (wajib)").fill("Draf awal E2E");

  await page.getByRole("button", { name: "Simpan draf" }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/materi/${slug}$`), { timeout: 15_000 });

  // 4. Checklist blocks publishing when source, check date, and language check are missing
  const publishBtn = page.getByRole("button", { name: "Terbitkan versi ini" });
  await expect(publishBtn).toBeDisabled();
  await expect(page.getByText("Minimal 1 sumber rujukan (tautan http/https)")).toBeVisible();

  // 5. Add source + check date, save v2 draft, confirm language, and publish
  await page.getByLabel("Sumber rujukan (satu URL per baris)").fill("https://oss.go.id");
  await page.getByLabel("Tanggal cek fakta terakhir").fill(today);
  await page.getByLabel("Catatan perubahan versi (wajib)").fill("Tambah sumber dan tanggal cek");
  await page.getByLabel("Bahasa sudah dibaca ulang: tanpa istilah akuntan, kalimat pendek").check();

  await page.getByRole("button", { name: "Simpan draf" }).click();
  await expect(page.getByText("Draf versi baru berhasil disimpan.")).toBeVisible({ timeout: 15_000 });

  await expect(publishBtn).toBeEnabled();
  await publishBtn.click();
  await expect(page.getByText("Versi ini sedang terbit dan dilihat pemilik warung.")).toBeVisible({
    timeout: 15_000,
  });

  // 6. Save & publish a revised v3 title, then roll back to v2 to verify exact text restoration
  await page.getByLabel("Judul materi").fill(v2Title);
  await page.getByLabel("Catatan perubahan versi (wajib)").fill("Ubah judul untuk uji rollback");
  await page.getByLabel("Bahasa sudah dibaca ulang: tanpa istilah akuntan, kalimat pendek").check();
  await page.getByRole("button", { name: "Simpan draf" }).click();
  await expect(page.getByText("Draf versi baru berhasil disimpan.")).toBeVisible({ timeout: 15_000 });
  await expect(publishBtn).toBeEnabled();
  await publishBtn.click();
  await expect(page.getByText("Versi ini sedang terbit dan dilihat pemilik warung.")).toBeVisible({
    timeout: 15_000,
  });

  // Roll back to Versi 2 (which had sources, date, and v1Title)
  const version2Card = page
    .getByRole("list", { name: "Daftar versi materi" })
    .locator("> li")
    .filter({ hasText: "Versi 2" });
  await version2Card.getByRole("button", { name: "Terbitkan lagi" }).click();
  const rollbackDialog = page.getByRole("dialog", { name: "Terbitkan ulang versi ini?" });
  await expect(rollbackDialog).toBeVisible();
  await rollbackDialog
    .getByLabel("Bahasa sudah dibaca ulang: tanpa istilah akuntan, kalimat pendek")
    .check();
  await rollbackDialog.getByRole("button", { name: "Terbitkan versi ini" }).click();
  await expect(page.getByText("Versi pilihan berhasil diterbitkan ulang.")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByLabel("Judul materi")).toHaveValue(v1Title);

  // 7. Log out and verify the published lesson appears in Belajar on / for a logged-out visitor
  await page.getByRole("button", { name: "Keluar", exact: true }).click();
  await expect(page.getByRole("link", { name: "Masuk", exact: true })).toBeVisible({ timeout: 15_000 });
  await page.goto("/");
  await expect(page.locator("#belajar").getByText(v1Title)).toBeVisible({ timeout: 15_000 });

  // 8. Log back in as admin and archive the test lesson
  await page.goto("/login");
  await page.getByLabel("Email Terdaftar").fill(adminEmail);
  await page.getByLabel("Password").fill(adminPassword);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/, { timeout: 15_000 });

  await page.goto(`/admin/materi/${slug}`);
  await page.getByRole("button", { name: "Arsipkan" }).click();
  const archiveDialog = page.getByRole("dialog", { name: "Arsipkan materi ini?" });
  await expect(archiveDialog).toBeVisible();
  await archiveDialog.getByRole("button", { name: "Ya, arsipkan" }).click();
  await expect(page.getByText("Materi diarsipkan. Pemilik warung tidak lagi melihat materi ini.")).toBeVisible({
    timeout: 15_000,
  });
});
