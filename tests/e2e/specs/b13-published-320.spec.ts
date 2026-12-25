import { expect, test } from "@playwright/test";

import { locales, texts } from "./b12t";
import { draftId, saveNewCampaigns } from "./b13-seed";

/** B-13: the editor fits 320 px. */
for (const locale of locales) {
  test(`${locale}: the editor fits 320 CSS px, and the controls are 44 CSS px or more`, async ({ page }) => {
    const t = texts[locale].DraftEditor;
    await page.setViewportSize({ width: 320, height: 800 });
    await saveNewCampaigns(page);
    await page.goto(`/${locale}/shelters/drafts/${draftId}`);
    await expect(page.locator("main h1")).toHaveText(t.editTitle);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const controls = [page.getByRole("button", { name: t.preview }), page.getByRole("main").getByRole("link", { name: t.backToDashboard })];
    for (const control of controls) expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  });
}
