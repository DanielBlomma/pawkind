import { expect } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { filtersWithNoResult, searchWithNoResult } from "./k3Steps";
import { allIds, expectList, locales, search, select, widths } from "./steps";

// K3: no result, the page says so and gives a way to clear the search and the filters.
for (const width of widths) {
  for (const locale of locales) {
    test(`K3 /${locale} at ${width} CSS px says that no campaign agrees and clears the search and the filters`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}`);
      await searchWithNoResult(page, locale);

      // Filters with no result: a search, three filters, then one clear.
      await filtersWithNoResult(page, locale);
      if (locale === "en") await proof(page, `k3-${width}`, search(page, locale));
      const clear = page.getByRole("button", { name: messages(locale).Browse.clear });
      await clear.click();
      await expectList(page, locale, allIds);
      await expect(search(page, locale)).toHaveValue("");
      for (const label of ["speciesLabel", "locationLabel", "causeLabel"] as const) {
        await expect(select(page, locale, label)).toHaveValue("");
      }
      await expect(search(page, locale)).toBeFocused();
      await expect(clear).toHaveCount(0);
    });
  }
}
