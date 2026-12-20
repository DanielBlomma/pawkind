import { expect, type Locator } from "@playwright/test";

import { test } from "../consoleErrors";
import { saveSettings } from "../pages";
import { card, labelGroups, labelText, locales, modelApp } from "./model";

// K4 edge case (B-71, #2248, #2249): at 320 CSS px with Larger text and high contrast, each label is fully visible.
test.use({ viewport: { width: 320, height: 800 } });

async function fullyVisible(label: Locator) {
  await label.scrollIntoViewIfNeeded();
  await expect(label).toBeVisible();
  const box = (await label.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  expect(await label.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
}

for (const locale of locales) {
  test(`K4 /${locale} at 320 px with Larger text and high contrast: each label is fully visible`, async ({ page }) => {
    await saveSettings(page, { "pawkind-text-size": "large", "pawkind-theme": "high-contrast" });
    const { labelled } = await labelGroups(locale);
    const text = labelText(locale);
    await page.goto(`${modelApp}/${locale}`);
    await expect(page.locator("html")).toHaveAttribute("data-text-size", "large");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "high-contrast");
    for (const { id } of labelled) await fullyVisible(card(page, id).getByText(text, { exact: true }));
    await fullyVisible(page.locator(".discover-featured").getByText(text, { exact: true }));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await page.goto(`${modelApp}/${locale}/campaigns/${labelled[0].id}`);
    await fullyVisible(page.getByRole("main").getByText(text, { exact: true }));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
}
