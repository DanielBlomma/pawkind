import { expect, type Page } from "@playwright/test";

import { card } from "../b14";
import { fill, messages, type Locale } from "../campaignText";
import type { Input } from "./input";
import { lunaPreview, lunaTitle, thanks } from "./lunaPreview";
import { miloUpdate } from "./miloUpdate";
import { newCampaign } from "./newCampaign";

/** TS-2: without login, make a campaign, add a sentence to the draft, approve and publish it, then publish an update. */
export async function shelter(page: Page, use: Input, locale: Locale) {
  const { NewCampaign, DraftEditor, Shelter } = messages(locale);
  const [main, title] = [page.getByRole("main"), lunaTitle(locale)];
  await newCampaign(page, use, locale);
  await use.press(card(page, fill(NewCampaign.campaignName, { animal: "Luna" })).getByRole("link", { name: DraftEditor.editLink }));
  await expect(main.getByLabel(DraftEditor.parts.title)).toHaveValue(title);
  await expect(main.getByLabel(DraftEditor.parts.need)).toHaveValue(/RM\s1,500\. .*: Eye surgery$/);
  await use.write(main.getByLabel(DraftEditor.parts.story), ` ${thanks}`);
  await use.press(main.getByRole("button", { name: DraftEditor.preview }));
  await lunaPreview(page, locale);
  await use.press(main.getByRole("button", { name: DraftEditor.approve }));
  await expect(page).toHaveURL(`/${locale}/shelters/demo`);
  await expect(card(page, title)).toContainText(Shelter.status.published);
  await use.press(card(page, title).getByRole("link", { name: DraftEditor.previewLink }));
  await lunaPreview(page, locale);
  await use.press(main.getByRole("link", { name: DraftEditor.backToDashboard }));
  await miloUpdate(page, use, locale);
}
