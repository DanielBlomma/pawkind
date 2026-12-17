import { expect } from "@playwright/test";
import type { Page } from "@playwright/test";

import en from "../../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../../apps/web/messages/ms.json" with { type: "json" };

export const locales = ["en", "ms"] as const;
export type Locale = (typeof locales)[number];
export const messages = { en: en.Donate, ms: ms.Donate };
export const campaignName = { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" };

// Values that must never go into a share.
export const ref = "SIM-ABCD-WXYZ";
export const receiptPath = (l: Locale) => `/${l}/campaigns/milo-vaccines/donate/receipt?ref=${ref}`;

export const shareText = (l: Locale) => messages[l].shareText.replace("{campaign}", campaignName[l]);
export const campaignUrl = (page: Page, l: Locale) => new URL(`/${l}/campaigns/milo-vaccines`, page.url()).href;
export const box = (page: Page) => page.locator(".donate-share");

/** Opens the receipt of RM 4,321. Returns the console errors. */
export async function openReceipt(page: Page, l: Locale) {
  const errors: string[] = [];
  page.on("console", (m) => void (m.type() === "error" && errors.push(m.text())));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript((r) => {
    const receipt = { reference: r, campaignId: "milo-vaccines", amount: 4321, date: "2026-12-15" };
    sessionStorage.setItem("pawkind-receipts", JSON.stringify({ [r]: receipt }));
  }, ref);
  await page.goto(receiptPath(l));
  await expect(page.locator("main h1")).toBeVisible();
  return errors;
}

/** Saves k{n}-1280.png and k{n}-390.png of the share item when BEVIS_DIR is set. */
export async function shots(page: Page, k: string) {
  if (!process.env.BEVIS_DIR) return;
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await box(page).scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${process.env.BEVIS_DIR}/${k}-${width}.png` });
  }
}
