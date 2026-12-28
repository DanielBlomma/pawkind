import { expect, type Page } from "@playwright/test";

import { photo, texts, type Loc } from "../b12t";
import { fillFacts } from "../b12t-flow";
import { expectSeen } from "../axeStates/seen";
import { editorId } from "../b22t/editor";

export type File = { name: string; mimeType: string; buffer: Buffer };

/** The texts, the field and the status line of the evidence on the page. */
export function evidenceOf(page: Page, locale: Loc) {
  const t = texts[locale];
  const main = page.getByRole("main");
  return { t, main, words: t.DraftEditor.evidence, errors: t.NewCampaign.errors.evidence, field: main.getByLabel(t.NewCampaign.evidenceLabel) };
}

/** From the own dashboard: New campaign, the photo, and the facts with this evidence file. It stays on step 2. */
export async function toStep2(page: Page, locale: Loc, file: File) {
  const { t, main, field } = evidenceOf(page, locale);
  await main.getByRole("link", { name: t.NewCampaign.title }).click();
  await main.getByLabel(t.NewCampaign.photoLabel).setInputFiles(await photo(page));
  await expect(main.getByRole("img", { name: t.NewCampaign.photoPreview })).toBeVisible();
  await main.getByRole("button", { name: t.NewCampaign.continue }).click();
  await fillFacts(page, locale);
  await field.setInputFiles(file);
}

/** Continue makes the draft, and its page opens. Gives the campaign id. */
export async function makeDraft(page: Page, locale: Loc) {
  await page.getByRole("main").getByRole("button", { name: texts[locale].NewCampaign.continue }).click();
  return editorId(page, locale);
}

/** The page says that the file is saved, and has no field. */
export async function expectSaved(page: Page, locale: Loc) {
  const { main, words, field } = evidenceOf(page, locale);
  await expectSeen(main.getByText(words.saved, { exact: true }));
  await expect(field).toHaveCount(0);
}
