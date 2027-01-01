import { expect } from "@playwright/test";

import { locales } from "../b12t";
import { editor, toStep3 } from "../b180/editor";
import { leaveSaved } from "../b180/saved";
import { stories } from "../b180/suggestions";
import { test } from "../consoleErrors";
import { sizes } from "./place";
import { typesOn } from "./typesOn";

for (const size of sizes) {
  for (const locale of locales) {
    test(`${locale} ${size.width}: K1 K2 the field in use stays at its place when a suggestion appears`, async ({ page }) => {
      const { t, main, field } = editor(page, locale);
      await page.setViewportSize(size);
      await page.clock.install();
      await page.goto(`/${locale}/shelters/new`);
      await toStep3(page, locale);
      await typesOn(page, locale);

      // The draft page. The template text is in the field again, so the panel has one suggestion.
      const template = stories(locale)[1];
      await field("story").fill(template);
      await leaveSaved(page, locale);
      await main.getByRole("link", { name: t.DraftEditor.editLink }).click();
      await expect(field("story")).toHaveValue(template);
      await typesOn(page, locale);
    });
  }
}
