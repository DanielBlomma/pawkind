import { expect } from "@playwright/test";

import { campaignViews } from "../../../../apps/web/lib/campaigns";
import { fill, messages } from "../campaignText";
import { test } from "../consoleErrors";
import { proof } from "../proofSteps";
import { expectFlowOf, expectReviewOf } from "./flow";
import { byId, locales, widths } from "./steps";

for (const locale of locales) {
  test(`K3 /${locale} the Donate button of each campaign opens the donation flow of that campaign`, async ({ page }) => {
    for (const view of campaignViews) {
      await page.goto(`/${locale}/campaigns/${view.campaign.id}`);
      await page.getByRole("link", { name: fill(messages(locale).Campaign.donate, { animal: view.animal.name }) }).click();
      await expectFlowOf(page, locale, view);
      await expectReviewOf(page, locale, view);
    }
  });
}

test("K3 the Donate button works with the keyboard only", async ({ page }) => {
  const view = byId("rimau-eye-treatment");
  await page.goto("/ms/campaigns/rimau-eye-treatment");
  const donate = page.getByRole("link", { name: "Derma kepada Rimau" });
  for (let i = 0; i < 30 && !(await donate.evaluate((element) => element === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(donate).toBeFocused();
  await page.keyboard.press("Enter");
  await expectFlowOf(page, "ms", view);
});

for (const width of widths) {
  test(`K3 proof at ${width} CSS px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/en/campaigns/lucky-rescue");
    await page.getByRole("link", { name: "Donate to Lucky" }).click();
    await expectFlowOf(page, "en", byId("lucky-rescue"));
    await proof(page, `k3-${width}`, page.getByRole("heading", { level: 1 }));
  });
}
