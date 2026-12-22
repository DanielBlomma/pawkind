import { expect, type Page } from "@playwright/test";

import { photo } from "../b12t";
import { fillFacts } from "../b12t-flow";
import { texts } from "../b19/login";
import { expectParts } from "../b28t/state";
import { drafts } from "../b28t/texts";

/** From the own dashboard: New campaign and the 3 steps, up to the button "Save as draft". */
export async function toSave(page: Page) {
  const t = texts.en.NewCampaign;
  const main = page.getByRole("main");
  await main.getByRole("link", { name: t.title }).click();
  await main.getByLabel(t.photoLabel).setInputFiles(await photo(page));
  await main.getByRole("button", { name: t.continue }).click();
  await fillFacts(page, "en");
  await main.getByRole("button", { name: t.continue }).click();
  return main.getByRole("button", { name: t.save });
}

/** The template label, the template text in the three fields, and the shelter can edit the fields. */
export async function expectTemplate(page: Page) {
  const t = texts.en;
  const main = page.getByRole("main");
  const label = main.getByRole("status").filter({ hasText: t.AiDraft.template.title });
  await expect(label).toContainText(t.AiDraft.template.text, { timeout: 40_000 });
  await expectParts(page, "en", drafts.en.template);
  for (const name of [t.DraftEditor.parts.title, t.DraftEditor.parts.story, t.DraftEditor.parts.need]) {
    await expect(main.getByLabel(name, { exact: true })).toBeEditable();
  }
}
