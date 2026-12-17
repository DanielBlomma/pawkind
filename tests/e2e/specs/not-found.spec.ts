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
  // A path with a dot and no locale segment does not go through the proxy, so the page uses the default locale.
  { path: "/xx/a.b", url: "/xx/a.b", locale: "en" },
  // A locale path with a dot goes through the proxy, so the page uses the locale of the path (B-45).
  { path: "/ms/a.b", url: "/ms/a.b", locale: "ms" },
  { path: "/en/a.b", url: "/en/a.b", locale: "en" },
  { path: "/unknown.txt", url: "/unknown.txt", locale: "en" },
  { path: "/unknown.txt/help", url: "/unknown.txt/help", locale: "en" },
  { path: "/api", url: "/api", locale: "en" },
  // The tester's edge cases (plan-b41 T2): a different unknown locale, mixed case, deep paths, a slash and a query.
  { path: "/fr/xx", url: "/en/fr/xx", locale: "en" },
  { path: "/Ms/xx", url: "/ms/xx", locale: "ms" },
  { path: "/ms/a/b/c", url: "/ms/a/b/c", locale: "ms" },
  { path: "/en/a/b/c", url: "/en/a/b/c", locale: "en" },
  { path: "/ms/settings/xx", url: "/ms/settings/xx", locale: "ms" },
  { path: "/ms/xx/", url: "/ms/xx", locale: "ms" },
  { path: "/ms/xx?a=1", url: "/ms/xx", locale: "ms" },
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

// The tester's checks (plan-b41 T2): each text of the 404 page is a message of the language of its lang.

type Locale = keyof typeof messages;
const otherLocale = { en: "ms", ms: "en" } as const;

function strings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value && typeof value === "object") return Object.values(value).flatMap(strings);
  return [];
}
const localeStrings: Record<string, Set<string>> = { en: new Set(strings(en)), ms: new Set(strings(ms)) };

// A text that is the same in both message files passes the check below, so the 404 texts must have a translation.
test("each Malay 404 text is not a copy of the English text", () => {
  for (const key of ["title", "text", "link"] as const) expect(ms.NotFound[key], key).not.toBe(en.NotFound[key]);
});

/** Each text node and each text attribute in the body, with the lang of its closest element with a lang. */
async function textsWithLang(page: Page) {
  return page.evaluate(() => {
    const result: { text: string; lang: string }[] = [];
    const langOf = (element: Element) => element.closest("[lang]")?.getAttribute("lang") ?? "";
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const element = node.parentElement;
      const text = node.textContent?.trim() ?? "";
      if (element && text && !element.closest("script, style, template")) result.push({ text, lang: langOf(element) });
    }
    for (const element of document.body.querySelectorAll("[aria-label], [title], [alt], [placeholder]")) {
      for (const name of ["aria-label", "title", "alt", "placeholder"]) {
        const text = element.getAttribute(name)?.trim();
        if (text) result.push({ text, lang: langOf(element) });
      }
    }
    return result;
  });
}

/** The page has a valid html lang, and each text is in the language of its lang. */
async function expectPageInLocale(page: Page, locale: Locale) {
  const lang = await page.locator("html").getAttribute("lang");
  expect(lang).toBe(locale);
  expect(Intl.getCanonicalLocales(lang ?? "")).toEqual([locale]);

  const texts = await textsWithLang(page);
  expect(texts.length).toBeGreaterThan(10);
  expect(texts.filter(({ text, lang }) => !localeStrings[lang]?.has(text))).toEqual([]);
  // The only text in the other language is the name of that language, in its link with its own lang.
  const other = otherLocale[locale];
  expect(texts.filter((entry) => entry.lang !== locale)).toEqual([{ text: messages[other].Languages[other], lang: other }]);

  await expect(page.getByRole("heading", { level: 1 })).toHaveText(messages[locale].NotFound.title);
  await expect(page.getByRole("main")).toContainText(messages[locale].NotFound.text);
  await expect(page.getByRole("main").getByRole("link", { name: messages[locale].NotFound.link })).toHaveAttribute(
    "href",
    `/${locale}`,
  );
  await expect(page).toHaveTitle(`${messages[locale].NotFound.title} – ${messages[locale].Metadata.title}`);
}

/** All axe issues of the lang rules (any impact), and the critical and serious issues, in each theme. */
async function expectNoAxeIssue(page: Page) {
  const select = page.getByRole("banner").getByRole("combobox");
  const themes = await select.locator("option").evaluateAll((options) =>
    options.map((option) => (option as HTMLOptionElement).value),
  );
  expect(themes.length).toBeGreaterThan(1);
  for (const theme of themes) {
    await select.selectOption(theme);
    const lang = await new AxeBuilder({ page })
      .withRules(["html-has-lang", "html-lang-valid", "valid-lang", "html-xml-lang-mismatch"])
      .analyze();
    expect(lang.violations.map((violation) => violation.id), `theme ${theme}`).toEqual([]);
    expect(lang.passes.map((rule) => rule.id), `theme ${theme}`).toEqual(
      expect.arrayContaining(["html-has-lang", "html-lang-valid"]),
    );
    expect(await seriousIssues(page), `theme ${theme}`).toEqual([]);
  }
}

// The pictures of the proof (BEVIS_DIR): the name of the picture for each address.
const pictures: Record<string, string> = {
  "/en/xx": "k1-en",
  "/ms/xx": "k1-ms",
  "/xx": "k1-no-locale",
  "/fr/xx": "k1-unknown-locale",
  "/MS/xx": "k1-uppercase",
  "/ms/a/b/c": "k1-deep",
  "/unknown.txt": "k1-file",
  "/ms/a.b": "k1-dot",
};

async function takePictures(page: Page, name: string | undefined) {
  if (!process.env.BEVIS_DIR || !name) return;
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
    await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}-${width}.png` });
  }
}

for (const javaScriptEnabled of [true, false]) {
  test.describe(`each text is in the language of the html lang (JavaScript ${javaScriptEnabled ? "on" : "off"})`, () => {
    test.use({ javaScriptEnabled });

    for (const { path, url, locale } of cases) {
      test(`${path} is a 404 page in ${locale}`, async ({ page }) => {
        const response = await page.goto(path);
        expect(response?.status()).toBe(404);
        expect(new URL(page.url()).pathname).toBe(url);
        await expectPageInLocale(page, locale);
        if (javaScriptEnabled) {
          await takePictures(page, pictures[path]);
          await expectNoAxeIssue(page);
        }
      });
    }

    // A browser with Malay as its language, and a visitor who chose Malay on an earlier visit.
    for (const visitor of ["browser language ms-MY", "earlier visit to /ms"] as const) {
      test.describe(visitor, () => {
        if (visitor === "browser language ms-MY") test.use({ locale: "ms-MY" });

        for (const { path, url, locale } of [
          { path: "/xx", url: "/ms/xx", locale: "ms" },
          { path: "/fr/xx", url: "/ms/fr/xx", locale: "ms" },
          { path: "/unknown.txt", url: "/unknown.txt", locale: "en" },
        ] as const) {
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

    // "a.b": a path with a dot (B-45).
    for (const rest of ["xx", "a.b"]) {
      for (const from of ["en", "ms"] as const) {
        const to = otherLocale[from];
        test(`the language link on /${from}/${rest} opens the 404 page in ${to}`, async ({ page }) => {
          await page.goto(`/${from}/${rest}`);
          const response = page.waitForResponse((answer) => new URL(answer.url()).pathname === `/${to}/${rest}`);
          await page.getByRole("link", { name: messages[to].Languages[to] }).click();
          expect((await response).status()).toBe(404);
          await expect(page).toHaveURL(`/${to}/${rest}`);
          await expectPageInLocale(page, to);
        });
      }
    }

    // B-45: the language link changes only the locale segment, and never adds a second one.
    test("on /ms/a.b the language links change only the locale, and Bahasa Melayu gives the 404 page in ms", async ({
      page,
    }) => {
      await page.goto("/ms/a.b");
      const languages = page.getByRole("banner");
      await expect(languages.getByRole("link", { name: en.Languages.en })).toHaveAttribute("href", "/en/a.b");
      await expect(languages.getByRole("link", { name: ms.Languages.ms })).toHaveAttribute("href", "/ms/a.b");
      const response = page.waitForResponse((answer) => new URL(answer.url()).pathname === "/ms/a.b");
      await languages.getByRole("link", { name: ms.Languages.ms }).click();
      expect((await response).status()).toBe(404);
      await expect(page).toHaveURL("/ms/a.b");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(ms.NotFound.title);
      await expectPageInLocale(page, "ms");
    });

    test("the Discover link of /ms/a/b/c opens Discover in ms", async ({ page }) => {
      await page.goto("/ms/a/b/c");
      await page.getByRole("main").getByRole("link", { name: ms.NotFound.link }).click();
      await expect(page).toHaveURL("/ms");
      await expect(page.locator("html")).toHaveAttribute("lang", "ms");
    });
  });
}
