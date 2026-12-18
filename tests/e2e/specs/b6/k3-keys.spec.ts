import { expect } from "@playwright/test";

import { allOn, allOnAttributes, widths } from "./data";
import { test } from "./fixture";
import { changeTheme, switchEachCheckbox } from "./keys";
import { attributes } from "./page";

for (const viewport of widths) {
  for (const mode of [
    { name: "standard", storage: {} },
    { name: "all settings on", storage: allOn },
  ]) {
    test.describe(`K3 ${viewport.width} CSS px, ${mode.name}`, () => {
      test.use({ viewport });

      test("/en/settings: the keyboard uses each kind of control", async ({ page }) => {
        await page.addInitScript((values) => {
          for (const [key, value] of Object.entries(values)) localStorage.setItem(key, value);
        }, mode.storage);
        await page.goto("/en/settings");
        const on = mode.name === "standard" ? {} : allOnAttributes;
        expect(await attributes(page)).toEqual(on);

        await switchEachCheckbox(page);
        expect(await attributes(page)).toEqual(on);

        await changeTheme(page);

        // The skip link and a language link with Enter.
        await page.goto("/en/settings");
        await page.keyboard.press("Tab");
        await page.keyboard.press("Enter");
        await expect(page.getByRole("main")).toBeFocused();
        await page.getByRole("link", { name: "Bahasa Melayu" }).focus();
        await page.keyboard.press("Enter");
        await expect(page).toHaveURL("/ms/settings");
        await page.keyboard.press("Tab");
        await expect(page.getByRole("link", { name: "Langkau ke kandungan utama" })).toBeFocused();
      });
    });
  }
}
