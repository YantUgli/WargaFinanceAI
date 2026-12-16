import { test, expect } from "@playwright/test";

test("landing offers the Android APK from the latest GitHub release", async ({ page }) => {
  await page.goto("/");

  // Hero link jumps to the app section
  await page.getByRole("link", { name: "Unduh aplikasi Android", exact: true }).click();
  const section = page.getByRole("region", { name: "Ada juga aplikasinya untuk HP Android" });
  await expect(section).toBeInViewport();

  const download = section.getByRole("link", { name: "Unduh aplikasi Android (APK)" });
  await expect(download).toHaveAttribute("href", /\/releases\/latest\/download\/WargaFinanceAI\.apk$/);
});
