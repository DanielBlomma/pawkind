import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { approvedShelter } from "../b22/steps";
import { draftJob } from "../b28/db";
import { expectLabel, saveDraft } from "../b28/steps";
import { takePictures } from "../proofSteps";
import { expectParts } from "./state";
import { drafts } from "./texts";

/** B-28 criterion 2 (tester): the worker of the e2e run has no API key. The editor shows the template draft. */
for (const locale of locales) {
  test(`${locale}: no API key gives the template draft in the editor`, async ({ page }) => {
    test.setTimeout(90_000);
    const t = texts[locale];
    const main = page.getByRole("main");
    await approvedShelter(page, locale);
    const id = await saveDraft(page, locale);
    await expectLabel(page, t.AiDraft.template.title, t.AiDraft.template.text);
    await expectParts(page, locale, drafts[locale].template);
    await expect(main.getByText(t.AiDraft.ai.title, { exact: true })).toHaveCount(0);
    await expect(main.getByLabel(t.DraftEditor.parts.title, { exact: true })).toBeEnabled();
    expect(draftJob(id)).toEqual([["succeeded", "template", "unavailable", "draft-v1"]]);
    await takePictures(page, locale === "en" ? "k2" : "k2-ms");
  });
}
