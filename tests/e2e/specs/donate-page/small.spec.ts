import { expect, test } from "@playwright/test";

test.describe("at 320 CSS px", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  test("the amount choices, the field, the button and the links are 44x44 CSS px or more", async ({ page }) => {
    await page.goto("/ms/campaigns/milo-vaccines/donate");
    await page.getByRole("radio", { name: "Jumlah lain" }).check();
    const targets = page.locator("main label.pk-choice, main input.pk-input, main button, main a");
    expect(await targets.count()).toBe(7);
    for (const target of await targets.all()) {
      const box = await target.boundingBox();
      const name = await target.evaluate((element) => element.outerHTML.slice(0, 80));
      expect(box?.width, name).toBeGreaterThanOrEqual(44);
      expect(box?.height, name).toBeGreaterThanOrEqual(44);
    }
  });

  test("each link of the review page is 44x44 CSS px or more", async ({ page }) => {
    await page.goto("/ms/campaigns/milo-vaccines/donate/review?amount=20");
    const links = page.locator("main a");
    expect(await links.count()).toBe(2);
    for (const link of await links.all()) {
      const box = await link.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(44);
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
  });
});
