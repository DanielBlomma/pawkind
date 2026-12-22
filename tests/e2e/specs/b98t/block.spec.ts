import { expect } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { colours, expectedColours } from "./colours";

/** The browser blocks the storage of the page, as with blocked site data. */
function blockStorage() {
  Object.defineProperty(window, "localStorage", {
    get() {
      throw new DOMException("The storage is blocked.", "SecurityError");
    },
  });
}

// B-98 criterion 4, error case: when the browser blocks the storage, the Theme select still sets the theme of the
// page, also after a client navigation, with no page error. After a reload the standard theme shows again.
for (const locale of locales) {
  test(`in ${locale}, with blocked storage the Theme select sets the theme until a reload`, async ({ page }) => {
    const { Header, Nav } = messages(locale);
    await page.addInitScript(blockStorage);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/${locale}/settings`);
    await page.waitForLoadState("networkidle");
    await page.getByRole("main").getByRole("combobox", { name: Header.theme }).selectOption(Header.themeHighContrast);
    expect(await colours(page)).toEqual(expectedColours("high-contrast"));
    await page.getByRole("banner").getByRole("link", { name: Nav.shelters }).click();
    await expect(page).toHaveURL(`/${locale}/shelters`);
    expect(await colours(page), "after a client navigation").toEqual(expectedColours("high-contrast"));
    await page.reload();
    expect(await colours(page), "after a reload").toEqual(expectedColours("default"));
  });
}
