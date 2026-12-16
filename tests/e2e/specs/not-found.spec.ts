import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import en from "../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../apps/web/messages/ms.json" with { type: "json" };
import { saveSettings, settingModes } from "./pages";

const messages = { en, ms } as const;
const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

// Each unknown address, the address after the redirects, and the language of the page.
const cases = [
  { path: "/en/xx", url: "/en/xx", locale: "en" },
  { path: "/ms/xx", url: "/ms/xx", locale: "ms" },
  { path: "/ms/help/xx", url: "/ms/help/xx", locale: "ms" },
  // No locale or an unknown locale: the proxy redirects to the default locale.
  { path: "/xx", url: "/en/xx", locale: "en" },
  { path: "/zz/foo", url: "/en/zz/foo", locale: "en" },
  // A locale with uppercase letters: the proxy redirects to the locale in lowercase.
  { path: "/EN/xx", url: "/en/xx", locale: "en" },
  { path: "/MS/xx", url: "/ms/xx", locale: "ms" },
  // A path with a dot does not go through the proxy, so the page uses the default locale.
  { path: "/xx/a.b", url: "/xx/a.b", locale: "en" },
  { path: "/ms/a.b", url: "/ms/a.b", locale: "en" },
  { path: "/unknown.txt", url: "/unknown.txt", locale: "en" },
  { path: "/unknown.txt/help", url: "/unknown.txt/help", locale: "en" },
  { path: "/api", url: "/api", locale: "en" },
] as const;

for (const { path, url, locale } of cases) {
  test(`${path} gives a 404 page with html lang ${locale} and text in ${locale}`, async ({ page, request }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    expect(new URL(page.url()).pathname).toBe(url);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(messages[locale].NotFound.title);
    await expect(page.getByRole("main")).toContainText(messages[locale].NotFound.text);
    await expect(page).toHaveTitle(`${messages[locale].NotFound.title} – ${messages[locale].Metadata.title}`);

    // The server HTML has the lang too, so it does not need JavaScript.
    const html = await (await request.get(path)).text();
    expect(html).toMatch(new RegExp(`^<!DOCTYPE html><html lang="${locale}"`));
  });
}

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  for (const { path, locale } of cases) {
    test(`${path} gives a 404 page with html lang ${locale} and text in ${locale}`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(404);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(messages[locale].NotFound.title);
      await expect(page.getByRole("main")).toContainText(messages[locale].NotFound.text);
    });
  }
});

/** The critical and serious axe issues of the page as it shows now. */
async function seriousIssues(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
  return results.violations
    .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
    .map((violation) => ({ id: violation.id, targets: violation.nodes.map((node) => node.target.join(" ")) }));
}

for (const mode of settingModes) {
  for (const { path } of cases) {
    test(`${path} 404 page has no critical or serious axe issue in each theme (${mode.name})`, async ({ page }) => {
      await saveSettings(page, mode.storage);
      await page.goto(path);
      // First the page as it loads (this finds html-has-lang), then each theme of the theme select.
      expect(await seriousIssues(page)).toEqual([]);
      const select = page.getByRole("banner").getByRole("combobox");
      const themes = await select.locator("option").evaluateAll((options) =>
        options.map((option) => (option as HTMLOptionElement).value),
      );
      expect(themes.length).toBeGreaterThan(1);

      for (const theme of themes) {
        await select.selectOption(theme);
        expect(await seriousIssues(page), `theme ${theme}`).toEqual([]);
      }
    });
  }
}
