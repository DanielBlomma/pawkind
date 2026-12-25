import { expect } from "@playwright/test";

import { test } from "../consoleErrors";

// The other 404 pages stay as before B-164: an unknown campaign, a shelter with no public page, /unknown.txt.
test.use({ document404: true });
const page404 = { en: ["Page not found", "Go to Discover"], ms: ["Halaman tidak dijumpai", "Pergi ke Teroka"] };
const cases = [
  { path: "/en/campaigns/no-such-campaign", lang: "en", texts: ["Campaign not found", "Find a campaign to support"] },
  { path: "/ms/campaigns/no-such-campaign", lang: "ms", texts: ["Kempen tidak ditemui", "Cari kempen untuk dibantu"] },
  { path: "/en/shelter/no-such-shelter", lang: "en", texts: page404.en },
  { path: "/ms/shelter/no-such-shelter", lang: "ms", texts: page404.ms },
  { path: "/unknown.txt", lang: "en", texts: page404.en },
] as const;
const brand = { en: "PawKind demo", ms: "Demo PawKind" };

for (const javaScriptEnabled of [true, false]) {
  test.describe(`JavaScript ${javaScriptEnabled ? "on" : "off"}`, () => {
    test.use({ javaScriptEnabled });
    for (const { path, lang, texts } of cases) {
      test(`${path} gives status 404 and the 404 page in ${lang}`, async ({ page }) => {
        const [heading, link] = texts;
        const title = `${heading} – ${brand[lang]}`;
        const html = await (await page.request.get(path, { maxRedirects: 0 })).text();
        expect(html).toMatch(new RegExp(`^<!DOCTYPE html><html lang="${lang}"`));
        expect(html).toContain(`<title>${title}</title>`);

        expect((await page.goto(path))?.status()).toBe(404);
        expect(new URL(page.url()).pathname).toBe(path);
        await expect(page.locator("html")).toHaveAttribute("lang", lang);
        await expect(page).toHaveTitle(title);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(heading);
        const back = page.getByRole("main").getByRole("link", { name: link });
        await expect(back).toHaveAttribute("href", `/${lang}`);
      });
    }
  });
}
