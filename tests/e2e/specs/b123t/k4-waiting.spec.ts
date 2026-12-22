import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { widths } from "../b19t/steps";
import { newShelter, signUpWith } from "../b62/signup";
import { checkPage } from "./look";
import { shot } from "./shot";
import { cards, later, saveNew } from "./steps";

/** B-123 K4: a waiting shelter reads the text on the card and in the editor, and has no publish. */
for (const width of widths) for (const locale of locales) {
  test(`${locale}, ${width}: a waiting shelter reads that it can publish after the approval`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    const luna = t.NewCampaign.campaignName.replace("{animal}", "Luna");
    await page.setViewportSize({ width, height: 900 });
    await signUpWith(page, newShelter(), locale);
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await saveNew(page, locale);
    await expect(page).toHaveURL(`/${locale}/shelters`);
    const card = cards(page, luna);
    await expect(card).toContainText(t.Shelter.status.draft);
    await expect(card.getByText(later[locale], { exact: true })).toBeVisible();
    await checkPage(page);
    await shot(page, card, "k4", locale);

    await card.getByRole("link", { name: t.DraftEditor.editLink }).click();
    await expect(main.getByText(later[locale], { exact: true })).toBeVisible();
    await shot(page, main.getByText(later[locale]), "k4", locale, "editor");
    await main.getByRole("button", { name: t.DraftEditor.preview }).click();
    await expect(main.locator("h1")).toHaveText(t.DraftEditor.previewTitle);
    await expect(main.getByRole("button", { name: t.DraftEditor.approve })).toHaveCount(0);
    await expect(main.getByRole("status").filter({ hasText: t.Shelter.waiting })).toBeVisible();
    await shot(page, main.getByRole("button", { name: t.DraftEditor.backToEdit }), "k4", locale, "preview");
  });
}
