import { pictures, sponsor } from "./b15t-flow";
import type { Page } from "@playwright/test";

import { expect, lines } from "./b15t";

/**
 * K4: the dashboard text is exactly the expected lines, so any new sentence fails, and no claim word shows
 * outside the illustrative label (in the visible and the hidden text of main, or in the title).
 */
export async function checkNoClaim(page: Page, locale: "en" | "ms", expected: string[], label: string, claim: RegExp) {
  await sponsor(page, locale, "milo-vaccines,lucky-rescue", "500");
  await page.goto(`/${locale}/sponsors/dashboard`);
  await expect(page.locator(".sponsor-list > li")).toHaveCount(2);
  expect(await lines(page.getByRole("main"))).toEqual(expected);
  const all = `${await page.title()} ${await page.getByRole("main").textContent()}`.replaceAll(label, "");
  expect(all.match(claim)).toBeNull();
  await pictures(page, locale === "en" ? "k4" : "k4-ms");
}
