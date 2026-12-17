import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import en from "../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../apps/web/messages/ms.json" with { type: "json" };

/** The tester's proof of B-45: the language links on a 404 path with a dot change only the locale segment. */

const messages = { en, ms } as const;
const locales = ["en", "ms"] as const;
const otherLocale = { en: "ms", ms: "en" } as const;

// Paths with one dot, more than one dot, a dot in a deeper segment, and no dot.
const rests = ["a.b", "a.b.c", "x/a.b", "abc"];
const dotRests = ["a.b", "a.b.c", "x/a.b"];

/** The console errors of the page, except the 404 of the document itself. */
function collectConsoleErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const isDocument404 = message.text().includes("status of 404") && message.location().url === page.url();
    if (!isDocument404) errors.push(`${message.text()} ${message.location().url}`);
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

async function seriousAxeIssues(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  return results.violations
    .filter((violation) => violation.impact === "critical" || violation.impact === "serious")
    .map((violation) => violation.id);
}

async function takePictures(page: Page, name: string) {
  if (!process.env.BEVIS_DIR) return;
  for (const [width, height] of [
    [1280, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
    await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}-${width}.png`, fullPage: true });
  }
}

function languageLink(page: Page, locale: "en" | "ms") {
  return page.getByRole("banner").getByRole("link", { name: messages[locale].Languages[locale], exact: true });
}

/** The 404 page in the locale: lang, title, h1, text, and no text of the other locale. */
async function expect404PageIn(page: Page, locale: "en" | "ms") {
  const t = messages[locale];
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  await expect(page).toHaveTitle(`${t.NotFound.title} – ${t.Metadata.title}`);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.NotFound.title);
  await expect(main).toContainText(t.NotFound.text);
  await expect(main).not.toContainText(messages[otherLocale[locale]].NotFound.title);
  await expect(main).not.toContainText(messages[otherLocale[locale]].NotFound.text);
  await expect(languageLink(page, locale)).toHaveAttribute("aria-current", "page");
}

/** Click the language link and expect the 404 page of the same path in the new locale. */
async function changeLanguage(page: Page, to: "en" | "ms", rest: string) {
  const path = `/${to}/${rest}`;
  const response = page.waitForResponse(
    (answer) => answer.request().resourceType() === "document" && new URL(answer.url()).pathname === path,
  );
  await languageLink(page, to).click();
  expect((await response).status(), path).toBe(404);
  await expect(page).toHaveURL(path);
  await expect404PageIn(page, to);
}

for (const locale of locales) {
  for (const rest of rests) {
    const path = `/${locale}/${rest}`;
    test(`K1 the language links on ${path} change only the locale segment`, async ({ page }) => {
      const errors = collectConsoleErrors(page);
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
      expect(errors).toEqual([]);
    });
  }
}

for (const rest of dotRests) {
  test(`K2 on /en/${rest}, Bahasa Melayu opens /ms/${rest} with Malay text and lang ms`, async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await page.goto(`/en/${rest}`);
    await page.waitForLoadState("networkidle");
    await changeLanguage(page, "ms", rest);
    expect(await seriousAxeIssues(page)).toEqual([]);
    if (rest === "a.b") await takePictures(page, "k2");
    expect(errors).toEqual([]);
  });
}

test("K2 /en/abc without a dot: Bahasa Melayu still opens /ms/abc in ms", async ({ page }) => {
  await page.goto("/en/abc");
  await changeLanguage(page, "ms", "abc");
});

for (const javaScriptEnabled of [true, false]) {
  test.describe(`JavaScript ${javaScriptEnabled ? "on" : "off"}`, () => {
    test.use({ javaScriptEnabled });

    test("K3 on /ms/a.b, English opens /en/a.b in en, and Bahasa Melayu opens /ms/a.b again", async ({ page }) => {
      const errors = collectConsoleErrors(page);
      expect((await page.goto("/ms/a.b"))?.status()).toBe(404);
      await expect404PageIn(page, "ms");
      await changeLanguage(page, "en", "a.b");
      if (javaScriptEnabled) {
        await page.waitForLoadState("networkidle");
        expect(await seriousAxeIssues(page)).toEqual([]);
        await takePictures(page, "k3");
      }
      await changeLanguage(page, "ms", "a.b");
      expect(errors).toEqual([]);
    });
  });
}
