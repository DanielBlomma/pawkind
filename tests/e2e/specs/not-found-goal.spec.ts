import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import en from "../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../apps/web/messages/ms.json" with { type: "json" };

// The goal of plan-b41: a user opens an address that does not exist, and the "page not found" screen has the
// correct page language, so a screen reader reads the text in English or in Bahasa Melayu.

const messages = { en, ms } as const;

for (const locale of ["en", "ms"] as const) {
  for (const width of [1280, 390]) {
    test(`/${locale}/no-such-page at ${width} CSS px is a 404 page that a screen reader reads in ${locale}`, async ({
      page,
    }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      page.on("console", (message) => {
        // Chromium logs the 404 status of the page itself as an error. That is the expected status, not a fault.
        if (message.type() === "error" && !message.text().includes("status of 404")) errors.push(message.text());
      });
      await page.setViewportSize({ width, height: 800 });

      const response = await page.goto(`/${locale}/no-such-page`);
      expect(response?.status()).toBe(404);

      // The page language is a valid language tag, and it is the language of the text.
      const lang = await page.locator("html").getAttribute("lang");
      expect(lang).toBe(locale);
      expect(Intl.getCanonicalLocales(lang ?? "")).toEqual([locale]);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(messages[locale].NotFound.title);
      await expect(page.getByRole("main")).toContainText(messages[locale].NotFound.text);
      await expect(page.getByRole("main").getByRole("link", { name: messages[locale].NotFound.link })).toBeVisible();

      // No element of the 404 text changes the language that the screen reader uses.
      const textLangs = await page
        .getByRole("main")
        .locator("h1, p, a")
        .evaluateAll((elements) => elements.map((element) => element.closest("[lang]")?.getAttribute("lang")));
      expect(textLangs.length).toBeGreaterThan(2);
      expect(new Set(textLangs)).toEqual(new Set([locale]));

      // The axe language rules find no issue, of any impact.
      const results = await new AxeBuilder({ page })
        .withRules(["html-has-lang", "html-lang-valid", "valid-lang", "html-xml-lang-mismatch"])
        .analyze();
      expect(results.violations.map((violation) => violation.id)).toEqual([]);

      expect(errors).toEqual([]);
    });
  }
}
