import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { approvedShelter } from "../b22/steps";
import { draftJob } from "../b28/db";
import { expectLabel, saveDraft } from "../b28/steps";
import { takePictures } from "../proofSteps";
import { previewAndApprove } from "./approve";
import { holdJobs, release, runStub } from "./hold";
import { expectNotPublic, expectParts } from "./state";
import { drafts } from "./texts";

/** B-28 criterion 5 (tester): a real AI draft (the worker with a model stub) is public only after the approval. */
for (const locale of locales) {
  test(`${locale}: the AI draft does not publish before Approve and publish after the preview`, async ({ page }) => {
    test.setTimeout(120_000);
    const [t, ai, name] = [texts[locale].AiDraft, drafts[locale].ai, locale === "en" ? "k5" : "k5-ms"];
    const shelter = await approvedShelter(page, locale);
    const kind = holdJobs(shelter.email);
    let id = "";
    try {
      id = await saveDraft(page, locale);
      runStub(kind, "warm");
    } finally {
      release(kind);
    }
    await expectLabel(page, t.ai.title, t.ai.text);
    await expectParts(page, locale, ai);
    expect(draftJob(id)).toEqual([["succeeded", "model", null, "draft-v1"]]);
    await expectNotPublic(page, locale, id, 1);
    await takePictures(page, name);
    await page.reload();
    await expectLabel(page, t.ai.title, t.ai.text);
    await expectNotPublic(page, locale, id, 1);
    await previewAndApprove(page, locale, id, shelter.email, ai, name);
  });
}
