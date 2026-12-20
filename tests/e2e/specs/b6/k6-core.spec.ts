import { expect } from "@playwright/test";

import { switchLanguage, useTheme } from "./core";
import { widths } from "./data";
import { test } from "./fixture";
import { attributes, look } from "./page";

for (const viewport of widths) {
  test.describe(`K6 ${viewport.width} CSS px`, () => {
    test.use({ viewport });

    test("each core function works in the simplified view", async ({ page }) => {
      await page.goto("/en/settings");
      await page.getByRole("checkbox", { name: "Simplified view" }).check();

      // The skip link, after a new page load.
      await page.reload();
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      await expect(page.getByRole("main")).toBeFocused();

      await useTheme(page);

      // The other settings, on and off.
      for (const name of ["High contrast", "Larger text", "Reduced motion"]) {
        await page.getByRole("checkbox", { name }).check();
        await page.getByRole("checkbox", { name }).uncheck();
      }

      await switchLanguage(page);

      // The links of the main navigation and of the footer.
      for (const [nav, name, path] of [
        ["Main", "For shelters", "/en/shelters"],
        ["Main", "For sponsors", "/en/sponsors"],
        ["Footer", "Help", "/en/help"],
        ["Main", "Discover", "/en"],
      ] as const) {
        await page.getByRole("navigation", { name: nav }).getByRole("link", { name }).click();
        await expect(page).toHaveURL(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        expect((await attributes(page)).view).toBe("simple");
      }

      // The user can switch the simplified view off again.
      await page.getByRole("contentinfo").getByRole("link", { name: "Settings" }).click();
      await page.getByRole("checkbox", { name: "Simplified view" }).uncheck();
      expect((await attributes(page)).view).toBeUndefined();
      expect((await look(page)).menu).toBe("row");
    });
  });
}
