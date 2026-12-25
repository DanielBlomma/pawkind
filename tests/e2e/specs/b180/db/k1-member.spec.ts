import { expect } from "@playwright/test";

import { locales, texts } from "../../b19/login";
import { auditEvents } from "../../b22/db";
import { cardOf } from "../../b22/editor";
import { sendButton } from "../../b22/send";
import { approvedShelter } from "../../b22/steps";
import { stored } from "../../b22t/db";
import { editorId } from "../../b22t/editor";
import { test } from "../../b66/restore";
import { editor, toStep3 } from "../editor";
import { typeEachPart } from "../typing";

/** B-180 criterion 1 for an approved shelter: the preview is live, and Save and Send keep the text of the screen. */
for (const locale of locales) {
  test(`${locale}: step 3 has the live preview; Save opens the draft with the same text`, async ({ page }) => {
    const { main, field, title, button } = editor(page, locale);
    const shelter = await approvedShelter(page, locale);
    await main.getByRole("link", { name: texts[locale].NewCampaign.title }).click();
    await toStep3(page, locale);
    await typeEachPart(page, locale);
    const text = await field("title").inputValue();
    await button(texts[locale].NewCampaign.save).click();
    const id = await editorId(page, locale);
    await expect(field("title")).toHaveValue(text);
    await expect(title).toHaveText(text);
    expect(auditEvents(id)).toEqual([["campaign.create", 1, shelter.email], ["campaign.edit", 2, shelter.email]]);
  });

  test(`${locale}: Send from step 3 sends the text of the screen`, async ({ page }) => {
    const { main, field } = editor(page, locale);
    await approvedShelter(page, locale);
    await main.getByRole("link", { name: texts[locale].NewCampaign.title }).click();
    await toStep3(page, locale);
    await typeEachPart(page, locale);
    const text = await field("title").inputValue();
    await (await sendButton(page, locale)).click();
    await expect(page).toHaveURL(`/${locale}/shelters`);
    await expect(main.getByRole("listitem")).toHaveCount(1);
    const card = cardOf(page, text);
    await expect(card).toContainText(texts[locale].Shelter.status.inReview);
    const href = await card.getByRole("link", { name: texts[locale].DraftEditor.previewLink }).getAttribute("href");
    const { status, revisions } = stored(String(href?.split("/").at(-1)?.split("?")[0]));
    expect([status, revisions.at(-1)?.[1].parts.title]).toEqual(["in_review", text]);
  });
}
