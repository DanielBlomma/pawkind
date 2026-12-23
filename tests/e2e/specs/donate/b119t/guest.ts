import { expect, type Page } from "@playwright/test";

import { fill, messages } from "../../campaignText";
import { rm } from "../receipt/helpers";
import { receiptRef } from "../steps";

export const names = { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" };

/** The page of a step: its path and its h1. Before the receipt, no login or account field. */
async function step(page: Page, path: string, heading: string, receipt = false) {
  await expect(page).toHaveURL(new RegExp(`^[^?]*${path}(\\?|$)`));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
  if (!receipt) await expect(page.locator("input[type=password], input[type=email]")).toHaveCount(0);
}

/** The steps of main: Discover, the campaign, the amount, the check, the receipt. It gives the reference. */
export async function guestDonation(page: Page, locale: "en" | "ms") {
  const t = messages(locale).Donate;
  const base = `/${locale}/campaigns/milo-vaccines`;
  await page.goto(`/${locale}`);
  await page.locator(".browse-list > li").getByRole("link", { name: names[locale] }).first().click();
  await step(page, base, names[locale]);
  await page.getByRole("main").getByRole("link", { name: fill(t.title, { animal: "Milo" }) }).first().click();
  await step(page, `${base}/donate`, fill(t.title, { animal: "Milo" }));
  await page.getByRole("radio", { name: rm("20") }).check();
  await page.getByRole("button", { name: t.continue }).click();
  await step(page, `${base}/donate/review`, t.reviewTitle);
  await page.getByRole("button", { name: t.paid }).click();
  await step(page, `${base}/donate/receipt`, t.receiptTitle, true);
  return receiptRef(page);
}
