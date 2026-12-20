import { expect, test } from "@playwright/test";

import { expectNoAxeIssue } from "./axe";
import { expectPageInLocale, langTitle } from "./locale";

const visits = [
  { path: "/xx", url: "/ms/xx", locale: "ms" },
  { path: "/fr/xx", url: "/ms/fr/xx", locale: "ms" },
  { path: "/unknown.txt", url: "/unknown.txt", locale: "en" },
] as const;

for (const javaScriptEnabled of [true, false]) {
  test.describe(langTitle(javaScriptEnabled), () => {
    test.use({ javaScriptEnabled });

    // A browser with Malay as its language, and a visitor who chose Malay on an earlier visit.
    for (const visitor of ["browser language ms-MY", "earlier visit to /ms"] as const) {
      test.describe(visitor, () => {
        if (visitor === "browser language ms-MY") test.use({ locale: "ms-MY" });

        for (const { path, url, locale } of visits) {
          test(`${path} is a 404 page in ${locale}`, async ({ page }) => {
            if (visitor === "earlier visit to /ms") expect((await page.goto("/ms"))?.status()).toBe(200);
            const response = await page.goto(path);
            expect(response?.status()).toBe(404);
            expect(new URL(page.url()).pathname).toBe(url);
            await expectPageInLocale(page, locale);
            if (javaScriptEnabled) await expectNoAxeIssue(page);
          });
        }
      });
    }
  });
}
