import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { approvedShelter } from "../b22/steps";
import { draftJob } from "../b28/db";
import { expectLabel, saveDraft } from "../b28/steps";
import { takePictures } from "../proofSteps";
import { holdJobs, release } from "./hold";
import { expectParts } from "./state";
import { drafts } from "./texts";

const t = texts.en;

/** B-28 criterion 2 (tester): no worker answers before the 30 s deadline. The wait ends with the template draft. */
test("no answer before the deadline gives the template draft", async ({ page }) => {
  test.setTimeout(120_000);
  const main = page.getByRole("main");
  const title = main.getByLabel(t.DraftEditor.parts.title, { exact: true });
  const shelter = await approvedShelter(page);
  const kind = holdJobs(shelter.email);
  try {
    const id = await saveDraft(page);
    await expectLabel(page, t.AiDraft.waiting.title, t.AiDraft.waiting.text);
    await expect(title).toBeDisabled();
    await expect(main.getByRole("button", { name: t.DraftEditor.preview })).toBeDisabled();
    await expectLabel(page, t.AiDraft.template.title, t.AiDraft.template.text);
    expect(draftJob(id)).toEqual([["queued", null, null, null]]);
  } finally {
    release(kind);
  }
  await expect(title).toBeEnabled();
  await expectParts(page, "en", drafts.en.template);
  await takePictures(page, "k2-deadline");
});
