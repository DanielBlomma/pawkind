import { expect, type Page } from "@playwright/test";

import { chip, countText } from "../../b7/steps";
import type { Input } from "../../b16/input";
import { type Locale, messages, progressText } from "../../campaignText";
import { receiptRef } from "../steps";

/**
 * From Discover: the chip "Food and care" (the count is announced), then the Coco campaign page with its raised amount
 * and target. The count check accepts the text with or without the type of help, so it is the same before B-96.
 */
export async function openCoco(page: Page, use: Input, locale: Locale, raised: number) {
  await page.goto(`/${locale}`);
  const food = chip(page, locale, "food");
  await expect(food).toBeEnabled();
  await use.press(food);
  await expect(page.getByRole("status")).toHaveText(new RegExp(`^${countText(locale, 2)}`));
  await use.press(page.locator(".browse-list > li").filter({ hasText: "Coco" }).getByRole("link"));
  await expect(page).toHaveURL(`/${locale}/campaigns/coco-food`);
  await expect(page.locator(".campaign-progress-text")).toHaveText(progressText(locale, raised, 400));
}

/** Opens Coco from Discover, gives RM 20 and gets the receipt. Gives the receipt reference. */
export async function giveToCoco(page: Page, use: Input, locale: Locale, raised: number) {
  const t = messages(locale);
  await openCoco(page, use, locale, raised);
  await use.press(page.getByRole("main").getByRole("link", { name: t.Campaign.donate.replace("{animal}", "Coco") }));
  await use.pick(page.getByRole("radio", { name: "RM 20" }));
  await use.press(page.getByRole("button", { name: t.Donate.continue }));
  await use.press(page.getByRole("button", { name: t.Donate.confirm }));
  const ref = await receiptRef(page, "coco-food");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.Donate.receiptTitle);
  return ref;
}
