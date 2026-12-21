import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { labelGroups, labelText, locales, modelApp, widths } from "./model";
import { picture } from "./picture";

// K4 (B-71): the campaign page of a campaign with a high predicted wait shows the label as text under the name.
for (const locale of locales) {
  for (const width of widths) {
    test(`K4 /${locale} at ${width}: the campaign page shows the label only for a high predicted wait`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const { labelled, other } = await labelGroups(locale);
      await page.goto(`${modelApp}/${locale}/campaigns/${labelled[0].id}`);
      const label = page.getByRole("main").getByText(labelText(locale), { exact: true });
      await expect(label).toBeVisible();
      await expect(page.locator("h1 + .campaign-labels > li").first()).toHaveText(labelText(locale));
      await picture(page, `k4-page-${locale}-${width}`);
      await page.goto(`${modelApp}/${locale}/campaigns/${other[0].id}`);
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.getByText(labelText(locale))).toHaveCount(0);
      await page.goto(`/${locale}/campaigns/${labelled[0].id}`);
      await expect(page.locator("h1")).toBeVisible();
      await expect(page.getByText(labelText(locale))).toHaveCount(0);
    });
  }
}
