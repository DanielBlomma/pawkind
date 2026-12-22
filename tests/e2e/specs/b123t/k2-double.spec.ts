import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { cards, openDemo, saveNew } from "./steps";

/** B-123 K2: a double click on "Approve and publish" gives one published campaign. */
for (const locale of locales) {
  test(`${locale}: a double click on Approve and publish in the demo gives one campaign`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    const luna = t.NewCampaign.campaignName.replace("{animal}", "Luna");
    await openDemo(page, locale);
    await saveNew(page, locale);
    await cards(page, luna).getByRole("link", { name: t.DraftEditor.editLink }).click();
    await main.getByLabel(t.DraftEditor.parts.title).fill("Twice");
    await main.getByRole("button", { name: t.DraftEditor.preview }).click();
    await main.getByRole("button", { name: t.DraftEditor.approve }).dblclick();
    await expect(page).toHaveURL(`/${locale}/shelters/demo`);
    await expect(cards(page, "Twice")).toHaveCount(1);
    await expect(cards(page, "Twice")).toContainText(t.Shelter.status.published);
    await expect(cards(page, luna)).toHaveCount(0);
  });
}
