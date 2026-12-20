import type { Page } from "@playwright/test";

import { type Locale, text } from "./data";

/** The ways back from the review page to the amount step. */
export const backWays = {
  "the browser Back button": (page: Page) => page.goBack(),
  "the Back link": (page: Page, locale: Locale) => page.getByRole("link", { name: text[locale].back }).click(),
  "the Change link": (page: Page, locale: Locale) => page.getByRole("link", { name: text[locale].change }).click(),
};
