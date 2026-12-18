import { expect } from "@playwright/test";

import { chooseBellaWithKeys } from "./keyboard";
import { notice, rows, tabTo, test } from "./steps";

test("at 320 CSS px a sponsor filters by Medical care, selects one campaign, and confirms a simulated sponsorship with only the keyboard", async ({ page }) => {
  await chooseBellaWithKeys(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your sponsorship");
  await expect(notice(page)).toContainText("Simulated");
  expect(await rows(page)).toEqual([
    ["Leg surgery for Bella – Selangor Stray Care", "RM 500"],
    ["Total", "RM 500"],
  ]);
  await tabTo(page, page.getByRole("button", { name: "Confirm simulated sponsorship" }));
  await page.keyboard.press("Enter");

  await expect(page).toHaveURL(/\/en\/sponsors\/confirmation\?ref=[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Thank you for your sponsorship");
  await expect(notice(page)).toContainText("Simulated");
  const confirmed = await rows(page);
  expect(confirmed.slice(2)).toEqual([
    ["Payment", "Simulated"],
    ["Leg surgery for Bella – Selangor Stray Care", "RM 500"],
    ["Total", "RM 500"],
  ]);
  const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(scroll).toBe(0);
});
