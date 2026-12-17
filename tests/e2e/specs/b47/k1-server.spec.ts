import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, messages } from "./steps";

// Ids that decodeURIComponent cannot decode: a bad hex pair, a lone %, a cut UTF-8 character, an overlong UTF-8 form.
const badIds = ["%ZZ", "%", "%E0%A4%A", "%C0%AF"];
const subPages = ["", "/donate", "/donate/review?amount=25", "/donate/receipt", "/sponsor"];

for (const locale of locales) {
  const t = messages[locale];
  for (const id of badIds) {
    test(`K1 server HTML of /${locale}/campaigns/${id} and its sub-pages is the campaign 404 page in ${locale}`, async ({
      page,
    }) => {
      for (const subPage of subPages) {
        const path = `/${locale}/campaigns/${id}${subPage}`;
        const response = await page.request.get(path, { maxRedirects: 0 });
        const html = await response.text();
        expect(response.status(), path).toBe(404);
        expect(html, path).not.toContain("__next_error__");
        expect(html, path).toMatch(new RegExp(`<html[^>]* lang="${locale}"`));
        expect(html, path).toContain(`<h1>${t.Campaign.notFoundTitle}</h1>`);
        expect(html, path).toContain(`<title>${t.Campaign.notFoundTitle} – ${t.Metadata.title}</title>`);
      }
    });
  }
}
