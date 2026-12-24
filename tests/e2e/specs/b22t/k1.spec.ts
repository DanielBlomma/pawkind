import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { cardOf, previewTitle } from "../b22/editor";
import { expectEvents, expectNewest } from "./audit";
import { editorId, newTitle, previewStory } from "./editor";
import { loggedInMember, makeCampaign } from "./flow";
import { pictures } from "./picture";
import { sendButton } from "../b22/send";

/** B-22 criteria 1 and 2: make, edit twice and send, with audit events. */
for (const locale of locales) {
  test(`${locale}: make, edit, publish; In review after a reload`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    const { email } = await loggedInMember(page, locale);
    let at = Date.now();
    await makeCampaign(page, locale);
    const id = await editorId(page, locale);
    const events: [string, number][] = [["campaign.create", 1]];
    expectEvents(id, events, email, at);

    const story = `Kiki ${locale} `.padEnd(1000, "x");
    at = Date.now();
    await previewStory(page, story, locale);
    await expect(main.getByRole("article")).toContainText(story);
    expectEvents(id, events.concat([["campaign.edit", 2]]), email, at);

    const title = `Help Kiki walk (${locale})`;
    at = Date.now();
    await newTitle(page, title, locale);
    await expect(previewTitle(page)).toHaveText(title);
    events.push(["campaign.edit", 2], ["campaign.edit", 3]);
    expectEvents(id, events, email, at);

    at = Date.now();
    await (await sendButton(page, locale)).click();
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await expect(cardOf(page, title)).toContainText(t.Shelter.status.inReview);
    expectEvents(id, events.concat([["campaign.publish", 3]]), email, at);
    expectNewest(id, "in_review", story);

    await page.reload();
    await expect(cardOf(page, title)).toContainText(t.Shelter.status.inReview);
    if (locale === "en") await pictures(page, "k1");
  });
}
