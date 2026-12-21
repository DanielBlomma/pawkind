import { expect, type Page } from "@playwright/test";

import { test } from "../consoleErrors";

const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

// B-98 criterion 1: Back during a slow shell link keeps the scroll position of the old page. The new page of the
// slow link must not move it to the top.
test("Back during a slow footer link restores the old Settings position", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/en/settings?review=old");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const before = await scrollY(page);
  expect(before).toBeGreaterThan(0);
  const footer = page.getByRole("contentinfo");
  await footer.getByRole("link", { name: "Help" }).click();
  await expect(page).toHaveURL("/en/help");
  await page.route(/\/en\/settings/, (route) => new Promise((resolve) => setTimeout(resolve, 1500)).then(() => route.continue()));
  await footer.getByRole("link", { name: "Settings" }).click();
  await page.goBack();
  await expect(page).toHaveURL("/en/settings?review=old");
  await page.waitForTimeout(2000); // The slow request ends.
  expect(await scrollY(page)).toBe(before);
});
