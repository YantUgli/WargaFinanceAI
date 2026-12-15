import { test, expect } from "@playwright/test";
import { registerFreshAccount, saveDailyTarget } from "./helpers";

test("a new owner registers, lands on Catat and sets the daily target", async ({ page }) => {
  await registerFreshAccount(page);

  await expect(page.getByRole("heading", { name: "Catat" })).toBeAttached();
  await expect(page.getByText("Halo pak/bu Sari Uji!")).toBeVisible();
  // First thing a new account is asked in the thread
  await expect(page.getByText(/target untung bersih harian/)).toBeVisible();

  await saveDailyTarget(page, "350000");
  await expect(page.getByLabel("Target untung harian (Rp)")).toHaveCount(0);
});
