import { expect, test } from "@playwright/test";

import { locales, noConsoleErrors, texts } from "./b12t";
import { lunaParts, publishedId, saveNewCampaigns } from "./b13-seed";

/** B-13 and B-181: a published demo campaign is a preview only on the shelter pages. The editor fits 320 px. */
for (const locale of locales) {
  test(`${locale}: a published campaign shows a preview only, and Discover does not show it`, async ({ page }) => {
    const t = texts[locale].DraftEditor;
    const checkConsole = noConsoleErrors(page);
    await saveNewCampaigns(page);
    await page.goto(`/${locale}/shelters/demo`);
    const main = page.getByRole("main");
    const card = main.getByRole("listitem").filter({ hasText: lunaParts.title });
    await card.getByRole("link", { name: t.previewLink }).click();
    await expect(page).toHaveURL(`/${locale}/shelters/drafts/${publishedId}`);
    await expect(main.getByRole("status")).toContainText(texts[locale].Shelter.status.published);
    await expect(main.getByRole("article")).toContainText(lunaParts.story);
    await expect(main.getByRole("button")).toHaveCount(0);
    await expect(main.getByRole("textbox")).toHaveCount(0);
    await page.goto(`/${locale}`);
    await expect(page.getByRole("main")).not.toContainText(lunaParts.title);
    checkConsole();
  });

}
