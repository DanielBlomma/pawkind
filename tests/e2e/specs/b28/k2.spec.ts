import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { auditEvents } from "../b22/db";
import { previewTitle } from "../b22/editor";
import { approvedShelter } from "../b22/steps";
import { draftJob } from "./db";
import { expectLabel, saveDraft } from "./steps";
import { sendButton } from "../b22/send";

/** B-28 criteria 2 and 5: without a model the editor shows the template draft; publish needs the preview. */
for (const locale of locales) {
  test(`${locale}: no model gives the template draft with its label, then preview and approve`, async ({ page }) => {
    test.setTimeout(90_000);
    const t = texts[locale];
    const main = page.getByRole("main");
    const shelter = await approvedShelter(page, locale);
    const id = await saveDraft(page, locale);
    await expectLabel(page, t.AiDraft.template.title, t.AiDraft.template.text);
    // The worker of the test has no model key: the model is not available, and the job keeps the template.
    expect(draftJob(id)).toEqual([["succeeded", "template", "unavailable", "draft-v1"]]);
    const title = main.getByLabel(t.DraftEditor.parts.title);
    await expect(title).toHaveValue(new RegExp(locale === "en" ? "^Help " : "^Bantu "));
    await expect(main.getByRole("button", { name: t.DraftEditor.send })).toHaveCount(0);

    await title.fill(`Luna (${locale})`);
    await main.getByRole("button", { name: t.DraftEditor.preview }).click();
    await expect(previewTitle(page)).toHaveText(`Luna (${locale})`);
    await (await sendButton(page, locale)).click();
    await expect(page).toHaveURL(`/${locale}/shelters`);
    const actions = ["campaign.create", "campaign.edit", "campaign.publish"];
    expect(auditEvents(id)).toEqual([1, 2, 2].map((revision, i) => [actions[i], revision, shelter.email]));
  });
}
