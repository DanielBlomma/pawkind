import { expect } from "@playwright/test";

import { proof } from "../../b12t-proof";
import { locales, texts } from "../../b19/login";
import { approvedShelter } from "../../b22/steps";
import { stored } from "../../b22t/db";
import { draftJob } from "../../b28/db";
import { expectLabel, saveDraft } from "../../b28/steps";
import { holdJobs, release, runStub } from "../../b28t/hold";
import { test } from "../../b66/restore";
import { expectSaved } from "../saved";
import { panelOf, typesAndAccepts } from "../suggestions";

// The real worker runs the draft job with a model stub. invented: the reply also has a fact that the shelter did not give.
const cases = [["warm", "ai", null], ["invented", "template", "rejected"]] as const;

/** B-180 criteria 2 and 4: with a model, the panel has the AI text, and only the facts of the shelter. */
for (const locale of locales) {
  for (const [mode, source, fallback] of cases) {
    test(`${locale}: K2 the suggestions after the model reply "${mode}", and one push saves one`, async ({ page }) => {
      test.setTimeout(120_000);
      const { ai, template } = texts[locale].AiDraft;
      const { t, items } = panelOf(page, locale);
      const kind = holdJobs((await approvedShelter(page, locale)).email);
      let id = "";
      try {
        id = await saveDraft(page, locale);
        await expect(page.getByText(t.waiting)).toBeVisible();
        runStub(kind, mode);
      } finally {
        release(kind);
      }
      const label = source === "ai" ? ai : template;
      await expectLabel(page, label.title, label.text);
      const { text } = await typesAndAccepts(page, locale, async () => {
        await expect(items.first()).toContainText(t[source]);
        await expect(items.last()).toContainText(t.template);
        await proof(page, `k2-${mode}-${locale}`);
      });
      await expectSaved(page, locale);
      expect(stored(id).revisions.at(-1)?.[1].parts.story).toBe(text);
      expect(draftJob(id)).toEqual([["succeeded", source === "ai" ? "model" : "template", fallback, "draft-v1"]]);
    });
  }
}
