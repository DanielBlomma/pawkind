import { expect, type Page } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales } from "../pages";
import { prepare, prototypePages } from "./prototypePages";

// The not-found campaign page is a 404 document. consoleErrors removes only the native 404 message of that document.
test.use({ document404: true });

/** The path and the query without the locale prefix. The same page in another language is not another page. */
const pageOf = (url: URL) => url.pathname.replace(new RegExp(`^/(${locales.join("|")})(?=/|$)`), "") + url.search;

const links = (page: Page) => page.locator("main a[href]:visible, header nav a[href]:visible");

/** The index of each visible link to another page of the app: first in main, then in the header navigation. */
async function exits(page: Page) {
  const here = new URL(page.url());
  const targets = await links(page).evaluateAll((items) =>
    items.map((item, index) => ({ index, inMain: Boolean(item.closest("main")), href: (item as HTMLAnchorElement).href })),
  );
  return targets
    .filter(({ href }) => {
      const url = new URL(href);
      return url.origin === here.origin && pageOf(url) !== pageOf(here);
    })
    .sort((a, b) => Number(b.inMain) - Number(a.inMain));
}

for (const locale of locales) {
  for (const path of prototypePages) {
    test(`/${locale}${path} has a link or an action to another page`, async ({ page }) => {
      await prepare(page);
      await page.goto(`/${locale}${path}`);
      await expect(page.locator("main h1")).toBeVisible();
      const [exit] = await exits(page);
      expect(exit, `/${locale}${path} has no link or action to another page`).toBeDefined();

      const start = page.url();
      await links(page).nth(exit.index).click();
      await expect(page).not.toHaveURL(start);
      await expect(page.locator("main h1")).toBeVisible();
    });
  }
}
