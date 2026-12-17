import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { takePictures } from "../proofSteps";
import { expect404PageIn, languageLink, locales, messages } from "./steps";

test.use({ document404: true });

// Paths with one dot, more than one dot, a dot in a deeper segment, and no dot.
const rests = ["a.b", "a.b.c", "x/a.b", "abc"];

for (const locale of locales) {
  for (const rest of rests) {
    const path = `/${locale}/${rest}`;
    test(`K1 the language links on ${path} change only the locale segment`, async ({ page }) => {
      expect((await page.goto(path))?.status()).toBe(404);
      await page.waitForLoadState("networkidle");
      const hrefs = await page.locator("a[href]").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
      expect(hrefs.filter((href) => /^\/(en|ms)\/(en|ms)(\/|$|\?)/.test(href ?? ""))).toEqual([]);
      await expect(languageLink(page, "en")).toHaveAttribute("href", `/en/${rest}`);
      await expect(languageLink(page, "ms")).toHaveAttribute("href", `/ms/${rest}`);
      await expect404PageIn(page, locale);

      // The server HTML has the same lang and h1, so the page does not need JavaScript.
      const t = messages[locale];
      const response = await page.request.get(path, { maxRedirects: 0 });
      expect(response.status()).toBe(404);
      const html = await response.text();
      expect(html).toMatch(new RegExp(`<html[^>]* lang="${locale}"`));
      expect(html).toContain(`<h1>${t.NotFound.title}</h1>`);
      if (path === "/ms/a.b") await takePictures(page, "k1");
    });
  }
}
