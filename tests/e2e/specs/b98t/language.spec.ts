import { expect, type Locator, type Page } from "@playwright/test";

import { current } from "../b98/current";
import { mainPages } from "../b98/mainPages";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";

/** The Nav key of the header or footer link of each main page. */
const pageKeys = { "": "discover", "/shelters": "shelters", "/sponsors": "sponsors", "/help": "help", "/settings": "settings" };

/** Clicks the language link, then checks the address, the document language and the aria-current links. */
async function changeTo(page: Page, link: Locator, locale: "en" | "ms", path: (typeof mainPages)[number]) {
  const { Nav, Languages, LanguagesShort } = messages(locale);
  await link.click();
  await expect(page).toHaveURL(`/${locale}${path}`);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await current(page), `/${locale}${path}`).toEqual([Nav[pageKeys[path]], `${LanguagesShort[locale]} ${Languages[locale]}`].sort());
}

// B-98 criterion 2: on each main page, the header language link opens the same page in the other language, and the
// footer language link opens it again in the first language, each with aria-current on the page and the language.
for (const locale of locales) {
  const other = locale === "en" ? "ms" : "en";
  test(`in ${locale}, the header and footer language links of each main page keep the page`, async ({ page }) => {
    const { Header, Languages } = messages(locale);
    for (const path of mainPages) {
      await page.goto(`/${locale}${path}`);
      const header = page.getByRole("banner").getByRole("navigation", { name: Header.language });
      await changeTo(page, header.getByRole("link", { name: Languages[other] }), other, path);
      await changeTo(page, page.getByRole("contentinfo").getByRole("link", { name: Languages[locale] }), locale, path);
    }
  });
}
