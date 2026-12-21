import { expect } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { current } from "./current";

// B-98 criterion 2: each header and footer page link opens the correct page. The link of the current page and the
// link of the current language have aria-current.
for (const locale of locales) {
  test(`in ${locale}, each shell page link opens its page, and the current page has aria-current`, async ({ page }) => {
    const { Nav, Languages, LanguagesShort } = messages(locale);
    const [banner, footer] = [page.getByRole("banner"), page.getByRole("contentinfo")];
    const language = `${LanguagesShort[locale]} ${Languages[locale]}`;
    await page.goto(`/${locale}/help`);
    for (const [area, name, path, title] of [
      [banner, "PawKind", "", Nav.discover],
      [banner, Nav.discover, "", Nav.discover],
      [banner, Nav.shelters, "/shelters", Nav.shelters],
      [banner, Nav.sponsors, "/sponsors", Nav.sponsors],
      [footer, Nav.help, "/help", Nav.help],
      [footer, Nav.settings, "/settings", Nav.settings],
    ] as const) {
      await area.getByRole("link", { name, exact: true }).click();
      await expect(page).toHaveURL(`/${locale}${path}`);
      await expect(page).toHaveTitle(new RegExp(`^${title} – `));
      expect(await current(page), name).toEqual([title, language].sort());
    }
  });
}
