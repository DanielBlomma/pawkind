import { expect } from "@playwright/test";

import { approvedShelter } from "../b22/steps";
import { draftJob } from "../b28/db";
import { holdJobs, release } from "../b28t/hold";
import { test } from "../consoleErrors";
import { type Case, cases, startWorker } from "./geminiWorker";
import { expectTemplate, toSave } from "./steps";

const limitMs = 10_000;

/**
 * B-89 criterion 3 (tester): without the key, with a wrong key, or when Gemini does not answer or sends a redirect,
 * the editor shows the template draft less than 10 s after "Save as draft". The real worker, draft workflow and
 * Gemini client run the job against a local stub of the Gemini API on E2E_PORT_BASE + 20, one case at a time.
 */
// In sequence in one worker; a failed case does not skip the next one.
test.describe.configure({ mode: "default" });

for (const [mode, fallback] of Object.entries(cases) as [Case, string][]) {
  test(`${mode}: the template draft shows in less than 10 s`, async ({ page }) => {
    test.setTimeout(120_000);
    const shelter = await approvedShelter(page);
    const kind = holdJobs(shelter.email);
    const worker = await startWorker(kind, mode);
    try {
      const save = await toSave(page);
      const start = Date.now();
      await save.click();
      // Step 3 also shows the template draft: wait for the editor of the saved draft.
      await expect(page).toHaveURL(/\/shelters\/drafts\//, { timeout: limitMs });
      await expectTemplate(page);
      const elapsed = Date.now() - start;
      test.info().annotations.push({ type: "template draft ms", description: String(elapsed) });
      const id = new URL(page.url()).pathname.split("/").at(-1) as string;
      expect(draftJob(id)).toEqual([["succeeded", "template", fallback, "draft-v1"]]);
      expect(elapsed, `the template draft showed after ${elapsed} ms`).toBeLessThan(limitMs);
    } finally {
      worker.kill();
      release(kind);
    }
  });
}
