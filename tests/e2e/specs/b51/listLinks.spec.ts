import { expect, type Locator, type Page } from "@playwright/test";

import { test } from "../consoleErrors";
import { tabTo } from "../donate/journey/steps";

const texts = {
  en: { donate: "Donate", closing: "Find an animal to help", all: "All" },
  ms: { donate: "Derma", closing: "Cari haiwan untuk dibantu", all: "Semua" },
} as const;

/** After Enter on the link (in the scope), the next Tab goes to the first control of the campaign list (chip All). */
async function enterGoesToTheList(page: Page, locale: keyof typeof texts, link: string, scope: Page | Locator = page) {
  await tabTo(page, scope.getByRole("link", { name: link, exact: true }));
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`/${locale}#campaigns`);
  const all = page.getByRole("button", { name: texts[locale].all, exact: true });
  await expect(all).toBeEnabled();
  await page.keyboard.press("Tab");
  await expect(all).toBeFocused();
}

for (const locale of ["en", "ms"] as const) {
  const t = texts[locale];

  test(`/${locale}: the header Donate link moves the keyboard focus to the campaign list`, async ({ page }) => {
    await page.goto(`/${locale}`);
    await enterGoesToTheList(page, locale, t.donate);
  });

  test(`/${locale}: the closing link moves the keyboard focus to the campaign list`, async ({ page }) => {
    await page.goto(`/${locale}`);
    // The hero has a link with the same name (B-96), so the test uses the link of the closing part.
    await enterGoesToTheList(page, locale, t.closing, page.locator(".discover-closing"));
  });

  test(`/${locale}/help: the header Donate link opens the campaign list of Discover`, async ({ page }) => {
    await page.goto(`/${locale}/help`);
    await enterGoesToTheList(page, locale, t.donate);
  });
}
