import { expect, test } from "@playwright/test";

import { readLocale } from "./k3Steps";
import { expectNoOtherLanguage } from "./otherLanguage";
import type { Result } from "./texts";

for (const width of [1280, 390]) {
  test.describe(`${width} CSS px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("K3: /en and /ms show the same demo page with translated text and the correct html lang", async ({ page }) => {
      const errors: string[] = [];
      page.on("console", (message) => {
        if (message.type() === "error") errors.push(message.text());
      });
      page.on("pageerror", (error) => errors.push(error.message));

      const result: Result = {};
      for (const locale of ["en", "ms"] as const) {
        result[locale] = await readLocale(page, locale, width);
      }

      expect(result.ms.structure).toEqual(result.en.structure);
      expect(result.en.structure.length).toBeGreaterThan(10);
      expectNoOtherLanguage(result);
      expect(errors).toEqual([]);
    });
  });
}
