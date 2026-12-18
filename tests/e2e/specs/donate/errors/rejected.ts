import { expect, type Page } from "@playwright/test";

import { recordsOfKey } from "../db";
import { holdAnswer, reviewKey } from "../steps";

/**
 * A review URL with a key that the API knows for another amount: the API answers 409, and the page shows the
 * rejected message. The first Confirm of RM 20 records the key; its answer never comes.
 */
export async function openRejected(page: Page, locale: "en" | "ms", confirm: string) {
  await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
  const { requests } = await holdAnswer(page);
  await page.getByRole("button", { name: confirm }).click();
  const key = await reviewKey(page);
  // The request must be in the route before the route goes away, else its answer comes.
  await expect.poll(() => requests.length).toBe(1);
  await expect.poll(() => recordsOfKey(key).length).toBe(1);
  // Leave the page first: an unroute lets the held answer come.
  await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=30&key=${key}`);
  await page.unrouteAll({ behavior: "ignoreErrors" });
  await page.getByRole("button", { name: confirm }).click();
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  return key;
}
