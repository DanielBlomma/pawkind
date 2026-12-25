import { expect } from "@playwright/test";

import { locales, texts } from "../../b19/login";
import { auditEvents } from "../../b22/db";
import { approvedShelter } from "../../b22/steps";
import { editorId } from "../../b22t/editor";
import { test } from "../../b66/restore";
import { editor, toStep3 } from "../editor";
import { typeEachPart } from "../typing";

/** B-180 criterion 1 for an approved shelter: the preview is live, and Save keeps the text of the screen. */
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
}
