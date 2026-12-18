import { expect, type Page } from "@playwright/test";

/** The saved text of the Luna campaign: the facts of the draft and the sentence of the shelter. */
export const thanks = "Thank you, donors, for your help.";

/** The preview shows the title, the story with the sentence of the shelter, and the funding target and care need. */
export async function lunaPreview(page: Page) {
  const preview = page.getByRole("main").locator(".draft-preview");
  await expect(preview.getByRole("heading", { level: 2 })).toHaveText("Help Luna: Eye surgery");
  await expect(preview.locator("p")).toHaveText([`Luna is a cat. ${thanks}`, /RM\s1,500\. .*: Eye surgery$/]);
}
