import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import en from "../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../apps/web/messages/ms.json" with { type: "json" };

/** The tester's proof of B-47: a campaign URL with a bad percent encoding gives a 404 page, not HTTP 500. */

const messages = { en, ms } as const;
const locales = ["en", "ms"] as const;
const otherLocale = { en: "ms", ms: "en" } as const;

// Ids that decodeURIComponent cannot decode: a bad hex pair, a lone %, a cut UTF-8 character, an overlong UTF-8 form.
const badIds = ["%ZZ", "%", "%E0%A4%A", "%C0%AF"];
const subPages = ["", "/donate", "/donate/review?amount=25", "/donate/receipt", "/sponsor"];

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

for (const locale of locales) {
  const t = messages[locale];
  const suffix = locale === "en" ? "" : "-ms";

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

  test(`K1 /${locale}/campaigns/%ZZ in the browser shows the campaign 404 page in ${locale}, with no axe issue`, async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page);
    const path = `/${locale}/campaigns/%ZZ`;
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await page.waitForLoadState("networkidle");
    expect(new URL(page.url()).pathname).toBe(path);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page).toHaveTitle(`${t.Campaign.notFoundTitle} – ${t.Metadata.title}`);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Campaign.notFoundTitle);
    await expect(main.getByText(t.Campaign.notFoundText, { exact: true })).toBeVisible();
    await expect(main).not.toContainText(messages[otherLocale[locale]].Campaign.notFoundTitle);
    const link = main.getByRole("link", { name: t.Campaign.notFoundLink });
    await expect(link).toHaveAttribute("href", `/${locale}`);
    expect(await seriousAxeIssues(page)).toEqual([]);
    await takePictures(page, `k1${suffix}`);
    await link.click();
    await expect(page).toHaveURL(`/${locale}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(t.Browse.title);
    expect(errors).toEqual([]);
  });

  // K2 keeps the behaviour from before the change: a valid campaign and its sub-pages still work.
  test(`K2 the valid campaign /${locale}/campaigns/milo-vaccines and its sub-pages still work in ${locale}`, async ({
    page,
  }) => {
    const pages = [
      { path: "/campaigns/milo-vaccines", h1: { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" } },
      { path: "/campaigns/milo%2Dvaccines", h1: { en: "Vaccines for Milo", ms: "Vaksin untuk Milo" } },
      { path: "/campaigns/milo-vaccines/donate", h1: { en: "Donate to Milo", ms: "Derma kepada Milo" } },
      { path: "/campaigns/milo-vaccines/donate/review?amount=25", h1: { en: "Check your donation", ms: "Semak derma anda" } },
      { path: "/campaigns/milo-vaccines/sponsor", h1: { en: "Sponsor Milo", ms: "Taja Milo" } },
    ];
    for (const { path, h1 } of pages) {
      const response = await page.request.get(`/${locale}${path}`, { maxRedirects: 0 });
      expect(response.status(), path).toBe(200);
      const html = await response.text();
      expect(html, path).toMatch(new RegExp(`<html[^>]* lang="${locale}"`));
      expect(html, path).toContain(`<h1>${h1[locale]}</h1>`);
    }

    const errors = collectConsoleErrors(page);
    const response = await page.goto(`/${locale}/campaigns/milo-vaccines`);
    expect(response?.status()).toBe(200);
    await page.waitForLoadState("networkidle");
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(pages[0].h1[locale]);
    await takePictures(page, `k2${suffix}`);
    await page.getByRole("link", { name: t.Campaign.donate.replace("{animal}", "Milo") }).click();
    await expect(page).toHaveURL(`/${locale}/campaigns/milo-vaccines/donate`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(pages[2].h1[locale]);
    expect(errors).toEqual([]);
  });
}
