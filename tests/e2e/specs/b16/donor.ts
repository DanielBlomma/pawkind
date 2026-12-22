import { expect, type Page } from "@playwright/test";

import { fill, messages, type Locale } from "../campaignText";
import { donorReceipt } from "./donorReceipt";
import type { Input } from "./input";
import { journeyText } from "./journeyText";
import { row } from "./row";

/** TS-1: from the home page, find an animal with a medical need, give RM 20 and get a simulated receipt. */
export async function donor(page: Page, use: Input, locale: Locale) {
  const { Causes, Campaign, Donate } = messages(locale);
  const { rimau, found } = journeyText[locale];
  const main = page.getByRole("main");
  await page.goto(`/${locale}`);
  const chip = main.getByRole("button", { name: Causes.medical });
  await expect(chip).toBeEnabled(); // Disabled until hydration (#2413).
  await use.press(chip);
  await expect(main.getByRole("status").filter({ hasText: found })).toHaveText(found);
  await use.press(main.getByRole("link", { name: rimau }));
  await expect(page).toHaveURL(`/${locale}/campaigns/rimau-eye-treatment`);
  await expect(main).toContainText(Campaign.verificationTitle);

  await use.press(main.getByRole("link", { name: fill(Campaign.donate, { animal: "Rimau" }) }));
  await use.pick(main.getByRole("radio", { name: "RM 20" }));
  await use.press(main.getByRole("button", { name: Donate.continue }));
  await expect(page).toHaveURL(`/${locale}/campaigns/rimau-eye-treatment/donate/review?amount=20`);
  await expect(row(page, Donate.reviewAmount).first()).toHaveText("RM 20");
  await expect(row(page, Donate.reviewCampaign)).toHaveText(rimau);
  await expect(main).toContainText(Donate.noticeTitle);
  await use.press(main.getByRole("button", { name: Donate.confirm }));

  await donorReceipt(page, locale);
}
