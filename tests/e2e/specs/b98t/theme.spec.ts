import { expect } from "@playwright/test";

import { prepare, prototypePages } from "../b16/prototypePages";
import { messages } from "../campaignText";
import { test } from "../consoleErrors";
import { locales } from "../pages";
import { colours, expectedColours } from "./colours";

test.use({ document404: true });

// B-98 criterion 4: the Theme select on Settings sets the colours of the body, header and footer of each page, also
// after a reload. The select and the High contrast checkbox show the same value.
for (const locale of locales) {
  for (const theme of ["high-contrast", "default"] as const) {
    test(`in ${locale}, the Theme select sets ${theme} on each page, also after a reload`, async ({ page }) => {
      test.setTimeout(180_000);
      const { Header, Settings } = messages(locale);
      const expected = expectedColours(theme);
      const select = page.getByRole("main").getByRole("combobox", { name: Header.theme });
      const checkbox = page.getByRole("checkbox", { name: Settings.contrastLabel });
      await prepare(page);
      await page.goto(`/${locale}/settings`);
      await page.waitForLoadState("networkidle");
      const [first, then] = [Header.themeDefault, Header.themeHighContrast];
      for (const label of theme === "default" ? [then, first] : [first, then]) await select.selectOption(label);
      await expect(checkbox).toBeChecked({ checked: theme !== "default" });
      expect(await colours(page)).toEqual(expected);
      for (const path of prototypePages) {
        await page.goto(`/${locale}${path}`);
        expect(await colours(page), path).toEqual(expected);
        await page.reload();
        expect(await colours(page), `${path} after a reload`).toEqual(expected);
      }
      await page.goto(`/${locale}/settings`);
      await page.waitForLoadState("networkidle");
      await checkbox.setChecked(theme === "default");
      await expect(select).toHaveValue(theme === "default" ? "high-contrast" : "default");
    });
  }
}
