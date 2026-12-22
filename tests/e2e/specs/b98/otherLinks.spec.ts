import { expect } from "@playwright/test";

import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { current } from "./current";

// B-98 criterion 2: How it works and the Donate pill open their Discover section, and the header and footer language
// links open the same page in the other language, with aria-current on the new language.
for (const locale of locales) {
  const other = locale === "en" ? "ms" : "en";
  test(`in ${locale}, the section links and the language links open the correct page`, async ({ page }) => {
    const { Nav, Header, Languages } = messages(locale);
    const [banner, footer] = [page.getByRole("banner"), page.getByRole("contentinfo")];
    for (const [name, id] of [[Nav.how, "how"], [Header.donate, "campaigns"]]) {
      await page.goto(`/${locale}/help`);
      await banner.getByRole("link", { name, exact: true }).click();
      await expect(page).toHaveURL(`/${locale}#${id}`);
      await expect(page.locator(`#${id} h2`).first()).toBeInViewport();
    }
    await page.goto(`/${locale}/settings`);
    await banner.getByRole("navigation", { name: Header.language }).getByRole("link", { name: Languages[other] }).click();
    await expect(page).toHaveURL(`/${other}/settings`);
    await expect(page.locator("html")).toHaveAttribute("lang", other);
    const there = messages(other);
    expect(await current(page)).toEqual([there.Nav.settings, `${there.LanguagesShort[other]} ${Languages[other]}`].sort());
    await footer.getByRole("link", { name: Languages[locale] }).click();
    await expect(page).toHaveURL(`/${locale}/settings`);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
  });
}
