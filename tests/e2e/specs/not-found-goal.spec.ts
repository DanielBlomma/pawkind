import AxeBuilder from "@axe-core/playwright";
import { expect } from "@playwright/test";

import en from "../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../apps/web/messages/ms.json" with { type: "json" };
import { test } from "./consoleErrors";

// The goal of plan-b41: a screen reader reads the "page not found" screen in en or ms.

test.use({ document404: true });

for (const locale of ["en", "ms"] as const) {
  for (const width of [1280, 390]) {
    test(`/${locale}/no-such-page at ${width} CSS px is a 404 page that a screen reader reads in ${locale}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      const response = await page.goto(`/${locale}/no-such-page`);
      expect(response?.status()).toBe(404);

      // The page language is a valid tag and the language of the text.
      const lang = await page.locator("html").getAttribute("lang");
      expect(lang).toBe(locale);
      expect(Intl.getCanonicalLocales(lang ?? "")).toEqual([locale]);
      const t = { en, ms }[locale].NotFound;
      const main = page.getByRole("main");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.title);
      await expect(main).toContainText(t.text);
      await expect(main.getByRole("link", { name: t.link })).toBeVisible();

      // No element of the text changes the language of the screen reader.
      const textLangs = await main.locator("h1, p, a").evaluateAll((all) => all.map((e) => e.closest("[lang]")?.getAttribute("lang")));
      expect(textLangs.length).toBeGreaterThan(2);
      expect(new Set(textLangs)).toEqual(new Set([locale]));

      // The axe language rules find no issue, of any impact.
      const rules = ["html-has-lang", "html-lang-valid", "valid-lang", "html-xml-lang-mismatch"];
      const results = await new AxeBuilder({ page }).withRules(rules).analyze();
      expect(results.violations.map((violation) => violation.id)).toEqual([]);
    });
  }
}
