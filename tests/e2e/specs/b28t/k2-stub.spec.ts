import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { approvedShelter } from "../b22/steps";
import { draftJob } from "../b28/db";
import { expectLabel, saveDraft } from "../b28/steps";
import { takePictures } from "../proofSteps";
import { holdJobs, release, runStub } from "./hold";
import { expectParts } from "./state";
import { drafts } from "./texts";

const t = texts.en;

/** B-28 criterion 2 (tester): the model stub fails or times out in the real worker. The editor shows the template. */
for (const mode of ["failed", "timeout"] as const) {
  test(`the model stub ${mode}: the editor shows the template draft`, async ({ page }) => {
    test.setTimeout(90_000);
    const shelter = await approvedShelter(page);
    const kind = holdJobs(shelter.email);
    try {
      const id = await saveDraft(page);
      runStub(kind, mode);
      await expectLabel(page, t.AiDraft.template.title, t.AiDraft.template.text);
      expect(draftJob(id)).toEqual([["succeeded", "template", mode, "draft-v1"]]);
    } finally {
      release(kind);
    }
    await expectParts(page, "en", drafts.en.template);
    await expect(page.getByRole("main").getByText(t.AiDraft.ai.title, { exact: true })).toHaveCount(0);
    await takePictures(page, `k2-${mode}`);
  });
}
