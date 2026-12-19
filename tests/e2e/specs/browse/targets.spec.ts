import { expect, test } from "@playwright/test";

test.describe("at 320 CSS px", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("each control of the browse list is 44x44 CSS px or more", async ({ page }) => {
    await page.goto("/ms");
    await page.getByRole("searchbox", { name: "Cari kempen" }).fill("a");
    const controls = page.locator(".browse-filters input, .browse-filters select, main button, .browse-list a");
    const count = await controls.count();
    expect(count).toBeGreaterThan(5);
    for (const control of await controls.all()) {
      const box = await control.boundingBox();
      const name = await control.evaluate((element) => element.outerHTML.slice(0, 80));
      expect(box?.width, name).toBeGreaterThanOrEqual(44);
      expect(box?.height, name).toBeGreaterThanOrEqual(44);
    }
  });
});
