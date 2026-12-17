import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { expectReflow, viewports } from "./reflow";
import { widths } from "./steps";

for (const viewport of viewports) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    test(`K5 proof at ${viewport.name}`, async ({ page }) => {
      await page.goto("/ms/campaigns/milo-vaccines");
      await expectReflow(page);
      await proof(page, viewport.picture, page.locator(".campaign-progress"));
    });
  });
}

for (const width of widths) {
  test(`K5 proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/ms/campaigns/putih-food");
    await page.getByRole("banner").getByRole("combobox").selectOption("high-contrast");
    await expectReflow(page);
    await proof(page, `k5-${width}`, page.getByRole("heading", { level: 1 }));
  });
}
