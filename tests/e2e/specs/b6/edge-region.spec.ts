import { expect } from "@playwright/test";

import { test } from "./fixture";

test.describe("K1 edge cases", () => {
  for (const region of [
    { locale: "sv-SE", timezoneId: "Europe/Stockholm" },
    { locale: "en-US", timezoneId: "America/New_York" },
  ]) {
    test.describe(`a browser in ${region.locale}`, () => {
      test.use(region);

      test("the Malay settings page stays Malay after a change and a reload", async ({ page }) => {
        await page.goto("/ms/settings");
        await page.getByRole("checkbox", { name: "Teks lebih besar" }).check();
        await page.reload();
        await expect(page).toHaveURL("/ms/settings");
        await expect(page.locator("html")).toHaveAttribute("lang", "ms");
        await expect(page.getByRole("heading", { level: 1, name: "Tetapan kebolehcapaian" })).toBeVisible();
        await expect(page.getByRole("checkbox", { name: "Teks lebih besar" })).toBeChecked();
        await page.getByRole("navigation", { name: "Bahasa" }).getByRole("link", { name: "English" }).click();
        await expect(page).toHaveURL("/en/settings");
        await expect(page.getByRole("checkbox", { name: "Larger text" })).toBeChecked();
      });
    });
  }
});
