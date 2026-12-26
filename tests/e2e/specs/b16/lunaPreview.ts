import { expect, type Page } from "@playwright/test";

import { fill, messages, type Locale } from "../campaignText";
import { journeyText } from "./journeyText";

/** The sentence that the shelter adds to the story, in each language. */
export const thanks = "Thank you, donors, for your help.";

/** The title of the Luna campaign, from the facts of the draft. */
export const lunaTitle = (locale: Locale) =>
  fill(messages(locale).CampaignDraft.title, { animalName: "Luna", careNeed: "Eye surgery" });

/** The preview shows the title, the funding target and care need, and the story with the sentence of the shelter. */
export async function lunaPreview(page: Page, locale: Locale) {
  const preview = page.getByRole("main").locator(".draft-preview");
  await expect(preview.getByRole("heading", { level: 2 })).toHaveText(lunaTitle(locale));
  const story = `${journeyText[locale].lunaIs} ${thanks}`;
  await expect(preview.locator(".campaign-text")).toHaveText([/RM\s1,500\. .*: Eye surgery$/, story]);
}
