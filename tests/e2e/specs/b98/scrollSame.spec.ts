import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { saveSettings, settingModes } from "../pages";

// B-98 criterion 1: a shell link to the same page without its fragment opens the page at the top, so the brand shows
// in full (390 CSS px, ms, Larger text and Simplified view on).
test("in ms, Discover after How it works opens at the top with the full brand", async ({ page }) => {
  await saveSettings(page, settingModes[1].storage);
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto("/ms#how");
  await page.evaluate(() => window.scrollTo(0, 30));
  await page.getByRole("banner").getByRole("link", { name: "Teroka", exact: true }).click();
  await expect(page).toHaveURL("/ms");
  const paw = () => page.evaluate(() => document.querySelector(".shell-paw")!.getBoundingClientRect().top);
  await expect.poll(paw).toBeGreaterThanOrEqual(0);
});
