import { expect } from "@playwright/test";

import { test } from "../../consoleErrors";
import { saveSettings } from "../../pages";
import { confirm20, row, text } from "./helpers";

// K3: the receipt shows the word Simulated as text in en and ms.
for (const locale of ["en", "ms"] as const) {
  test(`/${locale} the receipt shows "${text[locale].simulated}" as visible text in the notice and the payment row`, async ({ page }) => {
    await confirm20(page, locale);
    await expect(page).toHaveTitle(text[locale].pageTitle);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);

    const label = page.locator(".donate-notice").getByText(text[locale].simulated, { exact: true });
    await expect(label).toBeVisible();
    await expect(row(page, text[locale].payment)).toHaveText(text[locale].simulated);
    await expect(row(page, text[locale].payment)).toBeVisible();
    // The word is text of the page (innerText), not a picture, a CSS content or only an accessible name.
    const words = await page.locator("main").evaluate((main) => (main as HTMLElement).innerText.split(/\s+/));
    expect(words.filter((word) => word === text[locale].simulated).length).toBeGreaterThanOrEqual(2);
  });
}

test("in the high-contrast theme, the Simulated label is visible", async ({ page }) => {
  await saveSettings(page, { "pawkind-theme": "high-contrast" });
  await confirm20(page, "en");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "high-contrast");
  await expect(page.locator(".donate-notice").getByText("Simulated", { exact: true })).toBeVisible();
  await expect(row(page, "Payment")).toHaveText("Simulated");
});
