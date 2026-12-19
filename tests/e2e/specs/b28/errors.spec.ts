import { randomUUID } from "node:crypto";

import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { approvedShelter } from "../b22/steps";
import { luna } from "../b12t-flow";
import { dropTrigger, failInserts } from "../b22t/trigger";
import { expectLabel, saveDraft } from "./steps";

const t = texts.en;

/** B-28: the API gives an error, or does not answer in 5 s: a clear error, the template draft and the facts stay. */
for (const wait of [0, 7]) {
  test(`the AI draft when the API ${wait ? "does not answer" : "gives an error"}`, async ({ page }) => {
    test.setTimeout(90_000);
    const main = page.getByRole("main");
    const shelter = await approvedShelter(page);
    const name = `b28_${randomUUID().replaceAll("-", "")}`;
    failInserts(name, "workflow_runs", `NEW.shelter_id = (SELECT shelter_id FROM members WHERE email = '${shelter.email}')`, wait);
    try {
      await saveDraft(page);
      await expectLabel(page, t.AiDraft.error.title, t.AiDraft.error.text, "alert");
    } finally {
      dropTrigger(name, "workflow_runs");
    }
    await expect(main.getByLabel(t.DraftEditor.parts.title)).toHaveValue(/^Help /);
    await expect(main.getByText(luna.care).first()).toBeVisible();
    await main.getByRole("button", { name: t.DraftEditor.preview }).click();
    await expect(main.getByRole("button", { name: t.DraftEditor.approve })).toBeVisible();
  });
}
