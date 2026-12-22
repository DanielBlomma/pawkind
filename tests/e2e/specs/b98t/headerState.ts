import { expect, type Locator, type Page } from "@playwright/test";

import { settings } from "./picture";

/** Opens Settings with no saved setting, so each check of a checkbox scrolls the page as for a new user. */
export async function freshSettings(page: Page, locale: string) {
  await settings(page, locale);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForLoadState("networkidle");
}

/**
 * Opens a page with the saved settings and scrolls it: to the bottom, or with a link until the top of the link is at
 * the top of the viewport, so the paw is cut as in the B-103 fault.
 */
export async function scrolled(page: Page, url: string, link?: Locator) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
  if (link) await link.evaluate((a) => scrollTo({ top: a.getBoundingClientRect().top + scrollY, behavior: "instant" }));
  else await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  expect(await page.evaluate(() => scrollY), url).toBeGreaterThan(0);
}

/** Clicks a header link. The page must be the URL at scrollY 0, with the full paw and PawKind (B-98, B-103). */
export async function opensAtTop(page: Page, link: Locator, url: string) {
  await link.click();
  await expect(page).toHaveURL(url);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => scrollY), url).toBe(0);
  for (const part of [".shell-paw", ".shell-brand-name"]) {
    await expect(page.locator(part), `${url} ${part}`).toBeVisible();
    await expect(page.locator(part), `${url} ${part}`).toBeInViewport({ ratio: 1 });
  }
}

/** In the browser: the smaller side of each header link. */
export const headerSizes = () =>
  [...document.querySelectorAll("header a")].map((a) => {
    const { width, height } = a.getBoundingClientRect();
    return [a.textContent, Math.min(width, height)] as const;
  });
