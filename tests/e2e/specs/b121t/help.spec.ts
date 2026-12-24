import path from "node:path";

import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { checkHelp, words } from "./helpText";

// B-121 criterion 1: Help tells the true place of the Settings link, and the link is there, at 1280 and 390.
for (const width of [1280, 390]) {
  for (const locale of ["en", "ms"] as const) {
    test(`at ${width}, /${locale}/help says that the Settings link is in the footer, and it is`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/${locale}/help`);
      await checkHelp(page, locale);
      // The header has no Settings link and no menu button that can hide one.
      const banner = page.getByRole("banner");
      await expect(banner.getByRole("link", { name: words[locale].link, exact: true })).toHaveCount(0);
      // Each header link resolved to a URL: none is the Settings page, also with another name or an absolute URL.
      const urls = await banner.locator("a").evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href));
      const settings = new URL(`/${locale}/settings`, page.url()).href;
      expect(urls.map((url) => new URL(new URL(url).pathname, url).href)).not.toContain(settings);
      await expect(banner.getByRole("button")).toHaveCount(0);
      // The proof picture goes only to BEVIS_DIR, only when it is set.
      const dir = process.env.BEVIS_DIR;
      if (dir) await page.screenshot({ path: path.join(dir, `k1-${locale}-${width}.png`), fullPage: true });
      const link = page.getByRole("contentinfo").getByRole("link", { name: words[locale].link, exact: true });
      await link.scrollIntoViewIfNeeded();
      await expect(link).toBeInViewport();
      await link.click();
      await expect(page).toHaveURL(`/${locale}/settings`);
    });
  }
}
