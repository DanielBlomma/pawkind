import { expect, type Page } from "@playwright/test";

import { test } from "../consoleErrors";
import { tabTo } from "../donate/journey/steps";

const texts = {
  en: { donate: "Donate", closing: "Find an animal to help", search: "Search campaigns" },
  ms: { donate: "Derma", closing: "Cari haiwan untuk dibantu", search: "Cari kempen" },
} as const;

/** After Enter on the link, the next Tab goes to the first control of the campaign list (the search field). */
async function enterGoesToTheList(page: Page, locale: keyof typeof texts, link: string) {
  await tabTo(page, page.getByRole("link", { name: link, exact: true }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`/${locale}#campaigns`);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("searchbox", { name: texts[locale].search })).toBeFocused();
}

for (const locale of ["en", "ms"] as const) {
  const t = texts[locale];

  test(`/${locale}: the header Donate link moves the keyboard focus to the campaign list`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await enterGoesToTheList(page, locale, t.donate);
  });

  test(`/${locale}: the closing link moves the keyboard focus to the campaign list`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await enterGoesToTheList(page, locale, t.closing);
  });

  test(`/${locale}/help: the header Donate link opens the campaign list of Discover`, async ({ page }) => {
    await page.goto(`/${locale}/help`);
    await enterGoesToTheList(page, locale, t.donate);
  });
}
