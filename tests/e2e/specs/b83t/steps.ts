import { expect, type Page } from "@playwright/test";

import { photo } from "../b12t";
import { fillFacts } from "../b12t-flow";
import { texts, type Loc } from "../b19/login";
import { cardOf, editTitle, previewTitle } from "../b22/editor";
import { approvedShelter } from "../b22/steps";
import { editorId, newTitle } from "../b22t/editor";
import { sendButton } from "../b22/send";

export type File = { name: string; mimeType: string; buffer: Buffer };

/**
 * A new approved shelter makes a campaign with this evidence file in the editor: Save as draft, two edits with
 * a preview (revisions 2 and 3), then "Send to the moderator". check(id) runs after each save. Gives the campaign id.
 */
export async function sendToReview(page: Page, locale: Loc, evidence: File, title: string, check = (id: string) => {}) {
  const t = texts[locale];
  const main = page.getByRole("main");
  await approvedShelter(page, locale);
  await main.getByRole("link", { name: t.NewCampaign.title }).click();
  await main.getByLabel(t.NewCampaign.photoLabel).setInputFiles(await photo(page));
  await main.getByRole("button", { name: t.NewCampaign.continue }).click();
  await fillFacts(page, locale);
  await main.getByLabel(t.NewCampaign.evidenceLabel).setInputFiles(evidence);
  await main.getByRole("button", { name: t.NewCampaign.continue }).click();
  await main.getByRole("button", { name: t.NewCampaign.save }).click();
  const id = await editorId(page, locale);
  check(id);
  await editTitle(page, `${title} (draft)`, locale);
  await expect(previewTitle(page)).toHaveText(`${title} (draft)`);
  check(id);
  await newTitle(page, title, locale);
  await expect(previewTitle(page)).toHaveText(title);
  check(id);
  await (await sendButton(page, locale)).click();
  await expect(page).toHaveURL(`/${locale}/shelters`);
  await expect(cardOf(page, title)).toContainText(t.Shelter.status.inReview);
  check(id);
  return id;
}
