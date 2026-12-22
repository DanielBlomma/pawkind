import { expect, type Page } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { mainPages } from "./mainPages";

/** The theme of html and the header background. */
const themeOf = (page: Page) =>
  page.evaluate(() => {
    const header = getComputedStyle(document.querySelector("header")!).backgroundColor;
    return `${document.documentElement.dataset.theme ?? "default"} ${header}`;
  });

// B-98 criterion 4: the Theme select on Settings sets the theme of all main pages, also after a reload of each page.
for (const locale of locales) {
  test(`/${locale}/settings: the Theme select sets the theme of each main page, also after a reload`, async ({ page }) => {
    const { Header, Nav } = messages(locale);
    const select = page.getByRole("main").getByRole("combobox", { name: Header.theme });
    const looks: string[] = [];
    for (const [label, value] of [[Header.themeHighContrast, "high-contrast"], [Header.themeDefault, "default"]]) {
      await page.goto(`/${locale}/settings`);
      await page.waitForLoadState("networkidle");
      await select.selectOption({ label });
      const look = await themeOf(page);
      expect(look).toMatch(new RegExp(`^${value} rgb`));
      looks.push(look);
      await page.getByRole("banner").getByRole("link", { name: Nav.shelters }).click();
      await expect(page).toHaveURL(`/${locale}/shelters`);
      expect(await themeOf(page), "after a client navigation").toBe(look);
      for (const path of mainPages) {
        await page.goto(`/${locale}${path}`);
        expect(await themeOf(page), path).toBe(look);
        await page.reload();
        expect(await themeOf(page), `${path} after a reload`).toBe(look);
      }
      await expect(select).toHaveValue(value); // The last main page is Settings.
    }
    expect(looks[0].split(" ").slice(1)).not.toEqual(looks[1].split(" ").slice(1)); // Another header colour.
  });
}
