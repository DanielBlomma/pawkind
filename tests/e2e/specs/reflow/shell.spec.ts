import { expect, test } from "@playwright/test";

import { viewports } from "./viewports";

for (const viewport of viewports) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test("each shell control is 44x44 CSS px or more", async ({ page }) => {
      await page.goto("/ms/help");
      const controls = page.locator("body > a, header a, header select");
      expect(await controls.count()).toBe(11);
      for (const control of await controls.all()) {
        const box = await control.boundingBox();
        const name = await control.evaluate((element) => element.outerHTML.slice(0, 80));
        expect(box?.width, name).toBeGreaterThanOrEqual(44);
        expect(box?.height, name).toBeGreaterThanOrEqual(44);
      }
    });
  });
}
