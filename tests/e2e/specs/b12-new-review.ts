import { expect } from "@playwright/test";

import { dashboardCampaigns } from "../../../apps/web/lib/shelterDashboard";
import { expectLoaded, fill } from "./b12-new-helpers";
import type { NewCampaign } from "./b12-new-page";
import { leaveSaved } from "./b180/saved";

/** Step 3: the photo, and the facts at the fields. Back and forward keeps them. Then the draft is saved, and the dashboard opens. */
export async function reviewAndSave({ page, locale, main, heading, t, step }: NewCampaign) {
  await expect(heading).toContainText(step(3));
  await main.getByRole("button", { name: t.back }).click();
  await expect(heading).toContainText(step(2));
  await main.getByRole("button", { name: t.continue }).click();
  await expect(heading).toContainText(step(3));
  await expectLoaded(main.getByRole("img", { name: fill(t.photoAlt, { animal: "Bobby" }) }));
  const care = "Surgery on a broken leg";
  await expect(main.locator(".draft-sources dd")).toHaveText(["Bobby", care, "Bobby", t.species.dog, "RM 1,500", care]);
  await leaveSaved(page, locale);
}

/** The dashboard shows the new campaign first, with its photo and status Draft. */
export async function draftOnDashboard({ page, locale, main, text, t }: NewCampaign) {
  const name = fill(t.campaignName, { animal: "Bobby" });
  await expect(page).toHaveURL(`/${locale}/shelters/demo`);
  const cards = main.locator("li");
  await expect(cards).toHaveCount(dashboardCampaigns.length + 1);
  const card = cards.first();
  await expect(card.getByRole("heading", { level: 3 })).toHaveText(name);
  await expect(card.getByText(text.Shelter.status.draft, { exact: true })).toBeVisible();
  await expectLoaded(card.locator("img"));

  // A reload keeps the Draft.
  await page.reload();
  await expect(cards.first().getByRole("heading", { level: 3 })).toHaveText(name);
}
