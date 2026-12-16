import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import en from "../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../apps/web/messages/ms.json" with { type: "json" };

/** The tester's proof of B-44: an unknown campaign gets a 404 page with lang and text from the server. */

const messages = { en, ms } as const;
type Locale = keyof typeof messages;
const locales = ["en", "ms"] as const;
const otherLocale = { en: "ms", ms: "en" } as const;
const routes = [
  { name: "K1", suffix: "" },
  { name: "K2", suffix: "/donate" },
] as const;

// Unknown ids with special characters, and a very long id.
const unknownIds = [
  "unknown",
  "%3Cscript%3Ealert(1)%3C%2Fscript%3E",
  "a%22b'c",
  "kucing%20comel",
  "a+b",
  "%00",
  "milo-vaccines;x",
  "%20milo-vaccines",
  // The next-intl link header repeats the path, so an id of 8000 characters is too long for the request client.
  "x".repeat(3000),
];

// An id with a bad percent encoding, for example a link that a chat app cut in the middle of a character.
const badlyEncodedIds = ["%", "%C3"];

/** The checks of the raw server HTML, without a browser and without redirects. */
async function expectServerNotFound(page: Page, path: string, locale: Locale) {
  const response = await page.request.get(path, { maxRedirects: 0 });
  const html = await response.text();
  const t = messages[locale];
  expect(response.status(), path.slice(0, 80)).toBe(404);
  expect(html).not.toContain("__next_error__");
  expect(html).toMatch(new RegExp(`<html[^>]* lang="${locale}"`));
  expect(html).toContain(`<h1>${t.Campaign.notFoundTitle}</h1>`);
  expect(html).toContain(`<title>${t.Campaign.notFoundTitle} – ${t.Metadata.title}</title>`);
}

for (const { name, suffix } of routes) {
  for (const locale of locales) {
    test(`${name} server HTML of /${locale}/campaigns/{unknown id}${suffix} has status 404, lang and h1`, async ({
      page,
    }) => {
      for (const id of unknownIds) await expectServerNotFound(page, `/${locale}/campaigns/${id}${suffix}`, locale);
    });

    for (const id of badlyEncodedIds) {
      // B-47 (own plan): a bad percent encoding gives 500 without lang and h1. Remove fixme when B-47 is fixed.
      test.fixme(`${name} server HTML of /${locale}/campaigns/${id}${suffix} (bad encoding) has status 404, lang and h1`, async ({
        page,
      }) => {
        await expectServerNotFound(page, `/${locale}/campaigns/${id}${suffix}`, locale);
      });
    }
  }
}

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}
const localeStrings: Record<string, Set<string>> = { en: new Set(strings(en)), ms: new Set(strings(ms)) };

/** Each text node and each text attribute in the body, with the lang of its closest element with a lang. */
async function textsWithLang(page: Page) {
  return page.evaluate(() => {
    const result: { text: string; lang: string }[] = [];
    const langOf = (element: Element) => element.closest("[lang]")?.getAttribute("lang") ?? "";
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const element = node.parentElement;
      const text = node.textContent?.trim() ?? "";
      // A hidden element is not on the page, for example the streamed copy of a Suspense part (<div hidden id="S:0">).
      if (element && text && !element.closest("script, style, template, [hidden]"))
        result.push({ text, lang: langOf(element) });
    }
    for (const element of document.body.querySelectorAll("[aria-label], [title], [alt], [placeholder]")) {
      for (const attribute of ["aria-label", "title", "alt", "placeholder"]) {
        const text = element.getAttribute(attribute)?.trim();
        if (text) result.push({ text, lang: langOf(element) });
      }
    }
    return result;
  });
}

/** The page that the user sees: lang, title, h1, text and link of the locale, and no text of the other language. */
async function expectCampaignNotFound(page: Page, locale: Locale) {
  const t = messages[locale];
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  await expect(page).toHaveTitle(`${t.Campaign.notFoundTitle} – ${t.Metadata.title}`);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Campaign.notFoundTitle);
  await expect(main.getByText(t.Campaign.notFoundText, { exact: true })).toBeVisible();
  await expect(main.getByRole("link", { name: t.Campaign.notFoundLink })).toHaveAttribute("href", `/${locale}`);

  const texts = await textsWithLang(page);
  expect(texts.length).toBeGreaterThan(10);
  expect(texts.filter(({ text, lang }) => !localeStrings[lang]?.has(text))).toEqual([]);
  const other = otherLocale[locale];
  expect(texts.filter((entry) => entry.lang !== locale)).toEqual([{ text: messages[other].Languages[other], lang: other }]);
}

async function takePictures(page: Page, name: string) {
  if (!process.env.BEVIS_DIR) return;
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
    await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}-${width}.png` });
  }
}

/** The console errors of the page, except the 404 of the page itself. */
function collectConsoleErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const isDocument404 =
      message.text().includes("status of 404") && message.location().url === page.url();
    if (!isDocument404) errors.push(`${message.text()} ${message.location().url}`);
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

for (const javaScriptEnabled of [true, false]) {
  test.describe(`JavaScript ${javaScriptEnabled ? "on" : "off"}`, () => {
    test.use({ javaScriptEnabled });

    for (const { name, suffix } of routes) {
      for (const locale of locales) {
        const path = `/${locale}/campaigns/unknown${suffix}`;
        test(`${name} ${path} shows the campaign 404 page in ${locale}`, async ({ page }) => {
          const errors = collectConsoleErrors(page);
          const response = await page.goto(path);
          expect(response?.status()).toBe(404);
          expect(new URL(page.url()).pathname).toBe(path);
          if (javaScriptEnabled) await page.waitForLoadState("networkidle");
          await expectCampaignNotFound(page, locale);
          const picture = `${javaScriptEnabled ? name.toLowerCase() : "k3"}${locale === "en" ? "" : "-ms"}${suffix ? "-donate" : ""}`;
          if (javaScriptEnabled || name === "K1") await takePictures(page, picture);
          expect(errors).toEqual([]);
        });
      }
    }
  });
}

async function seriousIssues(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return results.violations
    .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
    .map((violation) => violation.id);
}

for (const { name, suffix } of routes) {
  for (const locale of locales) {
    const path = `/${locale}/campaigns/unknown${suffix}`;
    test(`${name} ${path} has no critical or serious axe issue in each theme`, async ({ page }) => {
      expect((await page.goto(path))?.status()).toBe(404);
      await expectCampaignNotFound(page, locale);
      const select = page.getByRole("banner").getByRole("combobox");
      const themes = await select.locator("option").evaluateAll((options) =>
        options.map((option) => (option as HTMLOptionElement).value),
      );
      expect(themes.length).toBeGreaterThan(1);
      for (const theme of themes) {
        await select.selectOption(theme);
        const lang = await new AxeBuilder({ page })
          .withRules(["html-has-lang", "html-lang-valid", "valid-lang"])
          .analyze();
        expect(lang.violations.map((violation) => violation.id), `theme ${theme}`).toEqual([]);
        expect(lang.passes.map((rule) => rule.id), `theme ${theme}`).toEqual(
          expect.arrayContaining(["html-has-lang", "html-lang-valid"]),
        );
        expect(await seriousIssues(page), `theme ${theme}`).toEqual([]);
      }
    });
  }
}

test.describe("JavaScript off", () => {
  test.use({ javaScriptEnabled: false });
  for (const { name, suffix } of routes) {
    test(`${name} an id of 8000 characters gives the campaign 404 page in ms`, async ({ page }) => {
      const response = await page.goto(`/ms/campaigns/${"x".repeat(8000)}${suffix}`);
      expect(response?.status()).toBe(404);
      await expectCampaignNotFound(page, "ms");
    });
  }
});

// The pages that worked before the change still work.
const knownPages = [
  { path: "/campaigns/milo-vaccines", h1: { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" } },
  { path: "/campaigns/milo%2Dvaccines", h1: { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" } },
  { path: "/campaigns/milo-vaccines/donate", h1: { en: "Donate to Milo", ms: "Derma kepada Milo" } },
  { path: "/campaigns/milo-vaccines/donate/review?amount=25", h1: { en: "Check your donation", ms: "Semak derma anda" } },
  { path: "/campaigns/milo-vaccines/sponsor", h1: { en: "Sponsor Milo", ms: "Taja Milo" } },
] as const;

for (const locale of locales) {
  for (const { path, h1 } of knownPages) {
    test(`/${locale}${path} of a known campaign still gives 200 and its page, also with the marker header`, async ({
      page,
    }) => {
      for (const headers of [{}, { "x-pawkind-campaign-not-found": "1" }] as Record<string, string>[]) {
        const response = await page.request.get(`/${locale}${path}`, { maxRedirects: 0, headers });
        expect(response.status(), JSON.stringify(headers)).toBe(200);
        const html = await response.text();
        expect(html).toMatch(new RegExp(`<html[^>]* lang="${locale}"`));
        expect(html).toContain(`<h1>${h1[locale]}</h1>`);
      }
      expect((await page.goto(`/${locale}${path}`))?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(h1[locale]);
    });
  }
}

test("an unknown locale does not show a campaign page", async ({ page }) => {
  for (const id of ["milo-vaccines", "unknown"]) {
    const response = await page.goto(`/fr/campaigns/${id}`);
    expect(response?.status()).toBe(404);
    expect(new URL(page.url()).pathname).toBe(`/en/fr/campaigns/${id}`);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(en.NotFound.title);
  }
});
