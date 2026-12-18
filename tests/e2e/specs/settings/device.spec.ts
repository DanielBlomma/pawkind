import { expect, test } from "@playwright/test";

import { look } from "./look";

test.describe("a device that asks for more contrast and reduced motion", () => {
  test.use({ contrast: "more", reducedMotion: "reduce" });

  test("the device preferences are the default, and a saved choice wins", async ({ page }) => {
    await page.goto("/en/settings");
    await expect(page.getByRole("checkbox", { name: "High contrast" })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Reduced motion" })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Larger text" })).not.toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Simplified view" })).not.toBeChecked();
    expect(await look(page)).toMatchObject({ background: "rgb(255, 255, 255)", motion: "reduce" });

    await page.getByRole("checkbox", { name: "High contrast" }).uncheck();
    await page.reload();
    await expect(page.getByRole("checkbox", { name: "High contrast" })).not.toBeChecked();
    expect(await look(page)).toMatchObject({ background: "rgb(251, 248, 243)", motion: "reduce" });
  });
});
