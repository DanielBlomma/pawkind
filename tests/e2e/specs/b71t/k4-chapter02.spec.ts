import { expect } from "@playwright/test";

import { nameOf } from "../b7/steps";
import { test } from "../consoleErrors";
import { labelGroups, labelText, locales, modelApp, widths } from "./model";
import { picture } from "./picture";

// K4 (B-71): Chapter 02 shows the labelled campaign with the smallest id, with the label. When no campaign has the
// label (the app with no model), it shows the old featured campaign milo-vaccines with no label.
for (const locale of locales) {
  for (const width of widths) {
    test(`K4 /${locale} at ${width}: Chapter 02 shows a labelled campaign, else milo-vaccines`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      const { labelled } = await labelGroups(locale);
      const smallest = labelled.map((card) => card.id).sort()[0];
      await page.goto(`${modelApp}/${locale}`);
      const chapter = page.locator(".discover-featured");
      await expect(chapter.getByRole("heading", { level: 2 })).toHaveText(nameOf(smallest, locale));
      await expect(chapter.getByText(labelText(locale), { exact: true })).toBeVisible();
      await expect(chapter.locator(`a[href$="/campaigns/${smallest}/donate"]`)).toBeVisible();
      await chapter.getByRole("heading", { level: 2 }).scrollIntoViewIfNeeded();
      await picture(page, `k4-ch02-${locale}-${width}`);
      await page.goto(`/${locale}`);
      await expect(chapter.getByRole("heading", { level: 2 })).toHaveText(nameOf("milo-vaccines", locale));
      await expect(chapter.getByText(labelText(locale))).toHaveCount(0);
    });
  }
}
