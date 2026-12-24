import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { expectPageInLocale, langTitle } from "../not-found/locale";
import { messages } from "../not-found/messages";
import { cases } from "./cases";
import { seeAtWidths } from "./seen";

test.use({ document404: true });

for (const javaScriptEnabled of [true, false]) {
  test.describe(langTitle(javaScriptEnabled), () => {
    test.use({ javaScriptEnabled });

    for (const { path, url, locale, title, pictures } of cases) {
      test(`${path} is the 404 page in ${locale}`, async ({ page }) => {
        const response = await page.goto(path);
        expect(response?.status()).toBe(404);
        const address = new URL(page.url());
        expect(address.pathname + address.search).toBe(url);
        await expectPageInLocale(page, locale);
        await expect(page).toHaveTitle(title);
        await seeAtWidths(page, locale, javaScriptEnabled ? (pictures ?? []) : []);

        // The server HTML is the 404 page, not the error document of Next.js or a page of app/[locale].
        const { NotFound } = messages[locale];
        const html = await (await page.request.get(path)).text();
        expect(html).toMatch(new RegExp(`^<!DOCTYPE html><html lang="${locale}"`));
        expect(html).toContain(`<title>${title}</title>`);
        expect(html).toMatch(new RegExp(`<h1[^>]*>${NotFound.title}</h1>`));
        expect(html).not.toContain("__next_error__");
      });
    }
  });
}
