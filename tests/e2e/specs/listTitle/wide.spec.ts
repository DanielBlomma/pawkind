import { expect, type Page } from "@playwright/test";

import { test } from "../consoleErrors";
import { saveSettings } from "../pages";

// At 1280 CSS px the Discover list title keeps the design size, and grows with Larger text (125 %).
test.use({ viewport: { width: 1280, height: 800 } });

const fontSize = (page: Page) => page.locator(".list-title").evaluate((element) => getComputedStyle(element).fontSize);

test("the standard title is 56.32 px", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".list-title")).toBeVisible();
  expect(await fontSize(page)).toBe("56.32px");
});

test("the title grows to 70.4 px with Larger text", async ({ page }) => {
  await saveSettings(page, { "pawkind-text-size": "large" });
  await page.goto("/en");
  await expect(page.locator("html")).toHaveCSS("font-size", "20px");
  expect(await fontSize(page)).toBe("70.4px");
});
