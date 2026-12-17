import { campaignViews } from "../../../../apps/web/lib/campaigns";
import { fill, messages } from "../campaignText";
import { test } from "../consoleErrors";
import { saveSettings, settingModes } from "../pages";
import { expectCampaignContent } from "./content";
import { expectFlowOf } from "./flow";
import { expectReflow, viewports } from "./reflow";
import { locales } from "./steps";

// K5: 320 CSS px and 200% zoom.
for (const viewport of viewports) {
  test.describe(viewport.name, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } });

    for (const mode of settingModes) {
      for (const locale of locales) {
        test(`K5 /${locale} each campaign page shows all its content without horizontal scroll (${mode.name})`, async ({ page }) => {
          await saveSettings(page, mode.storage);
          for (const view of campaignViews) {
            await page.goto(`/${locale}/campaigns/${view.campaign.id}`);
            await expectCampaignContent(page, locale, view);
            await expectReflow(page);
          }
          // The Donate link opens the flow also at this width.
          const view = campaignViews[campaignViews.length - 1];
          const name = fill(messages(locale).Campaign.donate, { animal: view.animal.name });
          await page.getByRole("link", { name }).click();
          await expectFlowOf(page, locale, view);
        });
      }
    }
  });
}
