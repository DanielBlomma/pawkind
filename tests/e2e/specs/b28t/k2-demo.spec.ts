import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { locales, texts } from "../b19/login";
import { openDraft } from "../b13t";
import { sql } from "../b28/db";
import { expectParts } from "./state";
import { drafts } from "./texts";

const demoJobs = () => sql(`SELECT count(*) FROM workflow_runs w JOIN shelters s ON s.id = w.shelter_id WHERE s.slug = 'paws-haven-kl' AND w.kind = 'campaign_draft'`);

/** B-28 (tester): the demo shelter without login keeps the template draft and starts no draft job. */
for (const locale of locales) {
  test(`${locale}: a draft of the demo shelter shows the template draft and starts no job`, async ({ page }) => {
    const t = texts[locale];
    const main = page.getByRole("main");
    await openDraft(page, locale);
    await expect(main.getByRole("status").filter({ hasText: t.AiDraft.template.title })).toContainText(t.AiDraft.template.text);
    await expectParts(page, locale, drafts[locale].template);
    await expect(main.getByLabel(t.DraftEditor.parts.title, { exact: true })).toBeEnabled();
    await expect(main.getByText(t.AiDraft.ai.title, { exact: true })).toHaveCount(0);
    expect(demoJobs()).toEqual([[0]]);
  });
}
