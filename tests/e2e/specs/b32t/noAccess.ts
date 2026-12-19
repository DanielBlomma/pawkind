import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";
import { expectNoAccess, provenancePath } from "../b32/provenance";

/** The main text of the no-access page of each slug. The pages of all slugs must be the same. */
export async function sameNoAccess(page: Page, locale: Loc, slugs: string[]) {
  const seen = new Set<string>();
  for (const slug of slugs) {
    await page.goto(provenancePath(locale, slug));
    await expectNoAccess(page, locale);
    seen.add((await page.getByRole("main").innerText()).trim());
  }
  expect([...seen]).toHaveLength(1);
  return [...seen][0];
}

/** The page has no link to a history page. */
export async function noHistoryLink(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator('a[href*="/provenance/"]')).toHaveCount(0);
}

/** The Log in link of the no-access page (only without login). */
export const logInLink = (page: Page, locale: Loc) =>
  page.getByRole("main").getByRole("link", { name: texts[locale].Provenance.logIn });
