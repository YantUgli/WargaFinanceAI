import { readFileSync } from "node:fs";
import { test, expect } from "@playwright/test";
import { openTab, registerFreshAccount } from "./helpers";

type Module = {
  id: string;
  title: string;
  badgeName: string;
  subMateris: unknown[];
  practiceScenario: { options: string[]; correctIndex: number; explanation: string };
};

const modules: Module[] = JSON.parse(readFileSync(new URL("../content/education.json", import.meta.url), "utf8"));
const mod = modules[0];
const { options, correctIndex, explanation } = mod.practiceScenario;
const wrongIndex = options.findIndex((_, i) => i !== correctIndex);

test("a quiz can be failed, then passed, and the completion survives a reload", async ({ page }) => {
  await registerFreshAccount(page);
  await openTab(page, "Belajar");

  await page.getByRole("button", { name: mod.title, exact: true }).click();
  await page.getByRole("button", { name: "Belajar Sekarang" }).click();

  // Walk through every lesson step to the quiz
  for (let i = 0; i < mod.subMateris.length; i++) {
    await page.getByRole("button", { name: "Selanjutnya" }).click();
  }
  await expect(page.getByText("Latihan Praktik Terakhir")).toBeVisible();

  // Wrong answer first: no explanation, no completion
  await page.getByRole("radio", { name: options[wrongIndex] }).check();
  await page.getByRole("button", { name: /^Kirim & Nilai/ }).click();
  await expect(page.getByText(/Jawaban Kurang Tepat/)).toBeVisible();
  await page.getByRole("button", { name: "Coba Lagi" }).click();

  // Right answer
  await page.getByRole("radio", { name: options[correctIndex] }).check();
  await page.getByRole("button", { name: /^Kirim & Nilai/ }).click();
  await expect(page.getByText("Jawaban Anda Benar!")).toBeVisible();
  await expect(page.getByText(explanation)).toBeVisible();

  await page.getByRole("button", { name: "Selesai, Kembali ke Katalog" }).click();
  await expect(page.getByText(`Selesai · Lencana ${mod.badgeName}`)).toBeVisible();
  await expect(page.getByText("1 / 5")).toBeVisible();

  // Completion is stored per account and survives a reload
  await page.reload();
  await openTab(page, "Belajar");
  await expect(page.getByText(`Selesai · Lencana ${mod.badgeName}`)).toBeVisible();
  await expect(page.getByText("1 / 5")).toBeVisible();
});
