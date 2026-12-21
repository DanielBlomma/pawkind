import { expect, type Page } from "@playwright/test";

import { chip, countText } from "../../b7/steps";
import type { Input } from "../../b16/input";
import { cardAmountText, type Locale, messages } from "../../campaignText";
import { receiptRef } from "../steps";

/** From Discover: the chip "Food and care" (count announced), then the Coco card with its amount (B-96 journey). */
export async function findCoco(page: Page, use: Input, locale: Locale, raised: number) {
  await page.goto(`/${locale}`);
  const food = chip(page, locale, "food");
  await expect(food).toBeEnabled();
  await use.press(food);
  await expect(page.getByRole("status")).toHaveText(countText(locale, 2, "food"));
  const card = page.locator(".browse-list > li").filter({ hasText: "Coco" });
  await expect(card.locator(".card-amount")).toHaveText(cardAmountText(locale, raised, 400));
  return card.getByRole("link");
}

/** Opens Coco, gives RM 20 and gets the receipt. Gives the receipt reference. */
export async function giveToCoco(page: Page, use: Input, locale: Locale, raised: number) {
  const t = messages(locale);
  await use.press(await findCoco(page, use, locale, raised));
  await expect(page).toHaveURL(`/${locale}/campaigns/coco-food`);
  await use.press(page.getByRole("main").getByRole("link", { name: t.Campaign.donate.replace("{animal}", "Coco") }));
  await use.pick(page.getByRole("radio", { name: "RM 20" }));
  await use.press(page.getByRole("button", { name: t.Donate.continue }));
  await use.press(page.getByRole("button", { name: t.Donate.confirm }));
  const ref = await receiptRef(page, "coco-food");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.Donate.receiptTitle);
  return ref;
}
