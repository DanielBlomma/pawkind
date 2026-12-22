import { expect, type Page } from "@playwright/test";

import { test } from "../consoleErrors";

const scrollY = (page: Page) => page.evaluate(() => window.scrollY);

// B-98 criterion 1: a page link of the footer opens the new page at the top, so the header shows in full, also when
// the answer of the server is slow. Back opens the old page at its old scroll position.
test("at 1280 CSS px, the footer link Settings opens Settings at the top, and Back restores Help", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.route(/\/en\/settings/, async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.continue();
  });
  await page.goto("/en/help");
  const link = page.getByRole("contentinfo").getByRole("link", { name: "Settings" });
  await link.scrollIntoViewIfNeeded();
  const before = await scrollY(page);
  expect(before).toBeGreaterThan(0);
  await link.click();
  await expect(page).toHaveURL("/en/settings");
  await expect(page.getByRole("heading", { level: 1, name: "Accessibility settings" })).toBeVisible();
  await expect.poll(() => scrollY(page)).toBe(0);
  await page.goBack();
  await expect(page).toHaveURL("/en/help");
  await expect.poll(() => scrollY(page)).toBe(before);
});
