import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { auditEvents } from "./db";
import { cardOf, editTitle, previewTitle } from "./editor";
import { approvedShelter, saveInApi } from "./steps";
import { sendButton } from "./send";

/** B-22 criteria 1 and 2: an approved shelter makes, edits, approves and publishes a campaign through the API. */
for (const locale of locales) {
  test(`${locale}: make, edit, approve and publish; the dashboard shows In review`, async ({ page, context }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    const shelter = await approvedShelter(page, locale);
    const id = await saveInApi(page, locale);
    const title = `Eyes of Luna (${locale})`;
    await editTitle(page, title, locale);
    await expect(previewTitle(page)).toHaveText(title);
    await (await sendButton(page, locale)).click();
    await expect(page).toHaveURL(`/${locale}/shelters`);

    const card = cardOf(page, title);
    await expect(card).toContainText(t.Shelter.status.inReview);
    const actions = ["campaign.create", "campaign.edit", "campaign.publish"];
    expect(auditEvents(id)).toEqual([1, 2, 2].map((revision, i) => [actions[i], revision, shelter.email]));

    // The campaign is in the API, not in the tab: a new tab shows it too.
    expect(await page.evaluate(() => Object.keys(sessionStorage))).toEqual([]);
    const other = await context.newPage();
    await other.goto(`/${locale}/shelters`);
    await expect(other.getByRole("main").getByRole("heading", { name: title })).toBeVisible();
    await card.getByRole("link", { name: t.DraftEditor.previewLink }).click();
    await expect(main.getByRole("status").filter({ hasText: t.Shelter.status.inReview })).toBeVisible();
    await expect(previewTitle(page)).toHaveText(title);
    await expect(main.getByRole("textbox")).toHaveCount(0);
  });
}
