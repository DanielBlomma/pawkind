import { expect } from "@playwright/test";

import { test } from "../consoleErrors";
import { texts } from "../b19/login";
import { auditEvents } from "../b22/db";
import { previewTitle } from "../b22/editor";
import { approvedShelter } from "../b22/steps";
import { setAiDraft } from "./db";
import { expectLabel, saveDraft } from "./steps";
import { sendButton } from "../b22/send";

const t = texts.en;
const parts = { title: "Luna needs your help", story: "Meet Luna, a cat.", need: "With RM 300, we can pay for: vet care" };

/** B-28 criterion 5: the AI draft shows with its label, and it is public only after the preview and the approval. */
test("an AI draft shows in the fields, and Send to the moderator sends it after the preview", async ({ page }) => {
  test.setTimeout(90_000);
  const main = page.getByRole("main");
  const shelter = await approvedShelter(page);
  const id = await saveDraft(page);
  await expectLabel(page, t.AiDraft.template.title, t.AiDraft.template.text);
  setAiDraft(id, parts);
  await page.reload();
  await expectLabel(page, t.AiDraft.ai.title, t.AiDraft.ai.text);
  await expect(main.getByLabel(t.DraftEditor.parts.story)).toHaveValue(parts.story);
  await expect(main.getByLabel(t.DraftEditor.parts.title)).toBeEnabled();
  expect(auditEvents(id)).toEqual([["campaign.create", 1, shelter.email]]);

  await main.getByRole("button", { name: t.DraftEditor.preview }).click();
  await expect(previewTitle(page)).toHaveText(parts.title);
  await (await sendButton(page)).click();
  await expect(page).toHaveURL("/en/shelters");
  const actions = ["campaign.create", "campaign.edit", "campaign.publish"];
  expect(auditEvents(id)).toEqual([1, 2, 2].map((revision, i) => [actions[i], revision, shelter.email]));
});
