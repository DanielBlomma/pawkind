import { expect, type Page } from "@playwright/test";

import { recordsOfKey } from "../db";
import { holdAnswer, reviewKey } from "../steps";

/** The radio and the button text of one payment method. */
export type Pay = { radio: string; button: string };

/**
 * A review URL with a key that the API knows for another amount: the API answers 409, and the page shows the
 * rejected message. The first push of RM 20 records the key; its answer never comes. The second URL is the first one
 * with only another amount, so the method and the key stay the same.
 */
export async function openRejected(page: Page, locale: "en" | "ms", pay: Pay) {
  await page.goto(`/${locale}/campaigns/milo-vaccines/donate/review?amount=20`);
  await page.getByRole("radio", { name: pay.radio }).check();
  const { requests } = await holdAnswer(page);
  await page.getByRole("button", { name: pay.button }).click();
  const key = await reviewKey(page);
  // The request must be in the route before the route goes away, else its answer comes.
  await expect.poll(() => requests.length).toBe(1);
  await expect.poll(() => recordsOfKey(key).length).toBe(1);
  const url = new URL(page.url());
  url.searchParams.set("amount", "30");
  // Leave the page first: an unroute lets the held answer come.
  await page.goto(url.pathname + url.search);
  await page.unrouteAll({ behavior: "ignoreErrors" });
  await expect(page.getByRole("radio", { name: pay.radio })).toBeChecked();
  await page.getByRole("button", { name: pay.button }).click();
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  return url.search;
}
