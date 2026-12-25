import { expect } from "@playwright/test";

import { locales, texts } from "../../b19/login";
import { cardOf } from "../../b22/editor";
import { sendButton } from "../../b22/send";
import { approvedShelter } from "../../b22/steps";
import { stored } from "../../b22t/db";
import { editorId } from "../../b22t/editor";
import { test } from "../../b66/restore";
import { editor, fillLuna } from "../editor";
import { typeEachPart } from "../typing";

/** B-180 criterion 1 for an approved shelter: Send keeps the text of the screen first. */
for (const locale of locales) {
  test(`${locale}: Send from the new draft sends the text of the screen`, async ({ page }) => {
    const { main, field } = editor(page, locale);
    await approvedShelter(page, locale);
    await main.getByRole("link", { name: texts[locale].NewCampaign.title }).click();
    await fillLuna(page, locale);
    await editorId(page, locale);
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
