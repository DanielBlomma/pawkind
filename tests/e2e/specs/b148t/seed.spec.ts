import { expect } from "@playwright/test";

import { apiPage, locales } from "../b75/shelter";
import { test } from "../consoleErrors";
import { expectPage } from "./visitor";

// B-148 edge cases: a seed shelter and the public page of the demo shelter have texts in English with no translation.
// The ms page shows the original with lang en and the note without a link. The en page shows no note.
for (const shelter of ["selangor-stray-care", "paws-haven-kl"]) {
  for (const locale of locales) {
    test(`edge /${locale}/shelter/${shelter}: the English seed texts, with the note only on the ms page`, async ({ page, request }) => {
      const { about, team } = await apiPage(request, shelter);
      expect(team.length).toBeGreaterThan(1);
      await page.goto(`/${locale}/shelter/${shelter}`);
      const kind = locale === "en" ? "own" : "original";
      await expectPage(page, shelter, about ?? "", team, { kind, source: "en", page: locale });
      await expect(page.locator(".campaign-translation")).toHaveCount(locale === "en" ? 0 : team.length + 1);
    });
  }
}
