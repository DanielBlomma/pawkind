import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { widths } from "./steps";

test("K1 a campaign at 0% and a campaign at 100% show the progress as text", async ({ page }) => {
  await page.goto("/en/campaigns/putih-food");
  await expect(page.getByRole("main").getByText("RM 0 raised of RM 600 (0%)", { exact: true })).toBeVisible();
  await page.goto("/ms/campaigns/coco-food");
  await expect(page.getByRole("main").getByText("RM 400 terkumpul daripada RM 400 (100%)", { exact: true })).toBeVisible();
});

for (const width of widths) {
  test(`K1 proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en/campaigns/milo-vaccines");
    await expect(page.getByText("RM 120 raised of RM 500 (24%)", { exact: true })).toBeVisible();
    await proof(page, `k1-${width}`, page.locator(".campaign-progress"));
  });
}

// K2 proof: the image of a dog with a name that says that it is a demo drawing.
for (const width of widths) {
  test(`K2 proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en/campaigns/bella-leg-surgery");
    await expect(page.getByRole("img", { name: "A demo drawing of a dog, not a photo of Bella" })).toBeVisible();
    await proof(page, `k2-${width}`, page.getByRole("heading", { level: 1 }));
  });
}
