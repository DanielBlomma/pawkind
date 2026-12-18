import { expect } from "@playwright/test";

import { test } from "./fixture";
import { look } from "./page";

/** Saves an invalid theme before the page loads. */
function purpleTheme() {
  localStorage.setItem("pawkind-theme", "purple");
}

test.describe("K1 edge cases", () => {
  test.describe("a device that asks for more contrast", () => {
    test.use({ contrast: "more" });

    test("an invalid saved value gives the device choice", async ({ page }) => {
      await page.addInitScript(purpleTheme);
      await page.goto("/en/settings");
      await expect(page.getByRole("checkbox", { name: "High contrast" })).toBeChecked();
      expect((await look(page)).background).toBe("rgb(255, 255, 255)");
    });
  });
});
