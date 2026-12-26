import { expect, type Page } from "@playwright/test";

import { photo } from "../b12t";
import { fillFacts } from "../b12t-flow";
import { texts, type Loc } from "../b19/login";
import { leaveSaved } from "../b180/saved";

/** From the dashboard on the screen: New campaign, the 3 steps, the saved draft, then Edit draft with its live preview. */
export async function draftPreview(page: Page, locale: Loc) {
  const t = texts[locale];
  const main = page.getByRole("main");
  await main.getByRole("link", { name: t.NewCampaign.title }).click();
  await main.getByLabel(t.NewCampaign.photoLabel).setInputFiles(await photo(page));
  await expect(main.getByRole("img", { name: t.NewCampaign.photoPreview })).toBeVisible();
  await main.getByRole("button", { name: t.NewCampaign.continue }).click();
  await fillFacts(page, locale);
  await main.getByRole("button", { name: t.NewCampaign.continue }).click();
  await leaveSaved(page, locale);
  await main.getByRole("link", { name: t.DraftEditor.editLink }).first().click();
  await openPreview(page, locale);
}

/** The draft editor shows the live preview (B-179). */
export async function openPreview(page: Page, locale: Loc) {
  const t = texts[locale].DraftEditor;
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.editTitle);
  await expect(main.getByRole("region", { name: t.preview, exact: true }).getByRole("article")).toBeVisible();
}

/** The intro of the live preview. */
export const introOf = (page: Page) => page.getByRole("main").locator("section:has(> .draft-preview) > p:not(.demo-label)");
