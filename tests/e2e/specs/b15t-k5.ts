import { sponsor } from "./b15t-flow";
import type { Page } from "@playwright/test";

import { expect } from "./b15t";

type Locale = "en" | "ms";

/** K5: each state of the sponsor pages. */
export const states: Record<string, (page: Page, locale: Locale) => Promise<void>> = {
  "discovery with errors": async (page, locale) => {
    await page.goto(`/${locale}/sponsors?amount=abc`);
    await expect(page.getByRole("main").getByRole("textbox")).toHaveValue("abc");
    await page.getByRole("main").getByRole("button").last().click();
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
    await expect(page.getByRole("main").getByRole("textbox")).toHaveAttribute("aria-invalid", "true");
  },
  review: async (page, locale) => {
    await page.goto(`/${locale}/sponsors/review?campaigns=milo-vaccines,oyen-sterilisation,lucky-rescue&amount=100`);
    await expect(page.locator(".donate-summary > div")).toHaveCount(4);
  },
  confirmation: async (page, locale) => {
    await sponsor(page, locale, "milo-vaccines,oyen-sterilisation,lucky-rescue", "100");
    await expect(page.locator(".donate-summary > div")).toHaveCount(7);
  },
  "unknown confirmation": async (page, locale) => {
    await page.goto(`/${locale}/sponsors/confirmation?ref=SIM-NONE-NONE`);
    await expect(page.getByRole("main").getByRole("link")).toBeVisible();
  },
  dashboard: async (page, locale) => {
    await sponsor(page, locale, "milo-vaccines,oyen-sterilisation,lucky-rescue", "100");
    await page.goto(`/${locale}/sponsors/dashboard`);
    await expect(page.locator(".sponsor-list > li")).toHaveCount(3);
  },
  "empty dashboard": async (page, locale) => {
    await page.goto(`/${locale}/sponsors/dashboard`);
    await expect(page.getByRole("main").getByRole("link")).toBeVisible();
  },
};

/** The controls in main that a user touches. A checkbox label is the target of its checkbox. */
export const controls = "a, button, select, input:not([type=checkbox]), label.pk-choice";
