import { expect } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";

const oldPlace = { en: "top of the page", ms: "bahagian atas" };

// B-102 criterion 1: Help says that the Theme select is on the Settings page. The footer link opens that page, and
// the Theme select is there.
for (const locale of locales) {
  test(`/${locale}/help says that the Theme select is on the Settings page`, async ({ page }) => {
    const { Help, Header, Nav } = messages(locale);
    await page.goto(`/${locale}/help`);
    const heading = page.getByRole("main").getByRole("heading", { level: 2, name: Help.themeTitle });
    const text = heading.locator("xpath=following-sibling::p[1]");
    await expect(text).toContainText(Nav.settings);
    await expect(text).not.toContainText(oldPlace[locale]);
    await page.waitForLoadState("networkidle");
    await page.getByRole("contentinfo").getByRole("link", { name: Nav.settings, exact: true }).click();
    await expect(page).toHaveURL(`/${locale}/settings`);
    await expect(page.getByRole("main").getByRole("combobox", { name: Header.theme })).toBeVisible();
  });
}
