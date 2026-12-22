import type { Page } from "@playwright/test";

import { settings } from "./picture";

/** Opens Settings with no saved setting, so each check of a checkbox scrolls the page as for a new user. */
export async function freshSettings(page: Page, locale: string) {
  await settings(page, locale);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForLoadState("networkidle");
}

/** In the browser: scrollY and the smaller side of each header link. */
export const headerState = () => ({
  y: scrollY,
  sizes: [...document.querySelectorAll("header a")].map((a) => {
    const { width, height } = a.getBoundingClientRect();
    return [a.textContent, Math.min(width, height)] as const;
  }),
});
