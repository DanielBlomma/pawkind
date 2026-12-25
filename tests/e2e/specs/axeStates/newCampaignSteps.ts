import { expect, type Page } from "@playwright/test";

import { pdf, pngPhoto } from "../b12-new-helpers";
import { expectSeen } from "./seen";
import type { Texts } from "./state";

/** The error summary of the new campaign form. */
export const summary = (page: Page, t: Texts) => page.getByRole("alert").filter({ hasText: t.NewCampaign.errorSummary });

/** The user sees the error summary with this error. */
export async function expectSummary(page: Page, t: Texts, error: string) {
  await expect(summary(page, t)).toContainText(error);
  await expectSeen(summary(page, t));
}

/** Continue of the current step. */
export const next = (page: Page, t: Texts) => page.getByRole("main").getByRole("button", { name: t.NewCampaign.continue }).click();

/** Step 1 with a photo and its preview. */
export async function selectPhoto(page: Page, t: Texts) {
  const main = page.getByRole("main");
  await main.getByLabel(t.NewCampaign.photoLabel).setInputFiles(await pngPhoto(page));
  await expect(main.getByRole("img", { name: t.NewCampaign.photoPreview })).toBeVisible();
}

/** Step 1 with a photo, then Continue to step 2. */
export async function toFacts(page: Page, t: Texts) {
  await selectPhoto(page, t);
  await next(page, t);
  await expect(page.getByRole("main").getByLabel(t.NewCampaign.animalNameLabel)).toBeVisible();
}

/** Step 2 with all facts, then Continue to step 3. */
export async function toReview(page: Page, t: Texts) {
  await toFacts(page, t);
  const main = page.getByRole("main");
  await main.getByLabel(t.NewCampaign.animalNameLabel).fill("Luna");
  await main.getByLabel(t.NewCampaign.species.cat).check();
  await main.getByLabel(t.NewCampaign.careNeedLabel).fill("Eye surgery");
  await main.getByLabel(t.NewCampaign.targetLabel).fill("1500");
  await main.getByLabel(t.NewCampaign.evidenceLabel).setInputFiles(pdf);
  await next(page, t);
  await expect(main.getByRole("button", { name: t.NewCampaign.save })).toBeVisible();
}
