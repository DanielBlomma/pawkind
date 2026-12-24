import { randomUUID } from "node:crypto";

import { expect } from "@playwright/test";

import { locales, texts } from "../b75/shelter";
import { test } from "../consoleErrors";

// The two pages are 404 documents. consoleErrors removes only their native 404 messages.
test.use({ document404: true });

// plan-b158 criterion 4, error case: lib/notFoundRewrites.ts (a merge conflict) keeps the shelter 404 of B-75 (main)
// and the campaign 404 of B-66. The server HTML has the lang of the locale and the 404 heading.
for (const locale of locales) {
  const t = texts[locale];
  const cases = [
    [`/${locale}/shelter/no-such-shelter`, t.NotFound.title],
    [`/${locale}/campaigns/${randomUUID()}`, t.Campaign.notFoundTitle],
  ];
  for (const [path, title] of cases) {
    test(`${path.split("/").slice(0, 3).join("/")}: an unknown id gives the 404 page`, async ({ page, request }) => {
      const answer = await request.get(path, { maxRedirects: 0 });
      expect(answer.status()).toBe(404);
      const html = await answer.text();
      expect(html).toMatch(new RegExp(`<html[^>]* lang="${locale}"`));
      expect(html).toMatch(new RegExp(`<h1[^>]*>${title}</h1>`));
      expect((await page.goto(path))?.status()).toBe(404);
      await expect(page).toHaveURL(path);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    });
  }
}
