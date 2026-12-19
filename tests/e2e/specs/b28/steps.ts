import { expect, type Page } from "@playwright/test";

import { photo } from "../b12t";
import { fillFacts } from "../b12t-flow";
import { texts, type Loc } from "../b19/login";

/**
 * From the own dashboard: New campaign, the 3 steps and Save as draft (as b22/steps saveInApi). It waits only for the
 * address of the editor, because the fields wait for the AI draft (B-28). It gives the id of the campaign.
 */
export async function saveDraft(page: Page, locale: Loc = "en") {
  const t = texts[locale].NewCampaign;
  const main = page.getByRole("main");
  await main.getByRole("link", { name: t.title }).click();
  await main.getByLabel(t.photoLabel).setInputFiles(await photo(page));
  await expect(main.getByRole("img", { name: t.photoPreview })).toBeVisible();
  await main.getByRole("button", { name: t.continue }).click();
  await fillFacts(page, locale);
  await main.getByRole("button", { name: t.continue }).click();
  await main.getByRole("button", { name: t.save }).click();
  await expect(page).toHaveURL(new RegExp(`/${locale}/shelters/drafts/[^/?]+\\?dashboard=own$`));
  return new URL(page.url()).pathname.split("/").at(-1) as string;
}

/** The label of the draft (B-28). The wait is longer than the deadline of the AI draft job (30 s). */
export async function expectLabel(page: Page, title: string, text: string, role: "status" | "alert" = "status") {
  const label = page.getByRole("main").getByRole(role).filter({ hasText: title });
  await expect(label).toContainText(text, { timeout: 40_000 });
}
