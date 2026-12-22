import { expect, test } from "@playwright/test";

import { cases } from "./cases";
import { messages } from "./messages";

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  for (const { path, locale } of cases) {
    test(`${path} gives a 404 page with html lang ${locale} and text in ${locale}`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(messages[locale].NotFound.title);
      await expect(page.getByRole("main")).toContainText(messages[locale].NotFound.text);
    });
  }
});
