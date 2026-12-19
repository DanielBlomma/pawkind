import { expect } from "@playwright/test";

import { test } from "../consoleErrors";

test.describe("at 320 CSS px", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("each control of the browse list, also each chip, is 44x44 CSS px or more", async ({ page }) => {
    await page.goto("/ms");
    const chips = page.getByRole("group", { name: "Jenis bantuan" }).getByRole("button");
    await expect(chips).toHaveCount(5);
    await chips.nth(4).click();
    await expect(chips.nth(4)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".browse-list > li")).toHaveCount(1);
    const controls = page.locator(".browse-chips button, main button, .browse-list a");
    for (const control of await controls.all()) {
      const box = await control.boundingBox();
      const name = await control.evaluate((element) => element.outerHTML.slice(0, 80));
      expect(box?.width, name).toBeGreaterThanOrEqual(44);
      expect(box?.height, name).toBeGreaterThanOrEqual(44);
    }
  });
});
