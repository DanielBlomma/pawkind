import { expect } from "@playwright/test";

import { dashboardCampaigns } from "../../../apps/web/lib/shelterDashboard";
import { expectLoaded, fill } from "./b12-new-helpers";
import type { NewCampaign } from "./b12-new-page";

/** Step 3: the photo and all facts. Back and forward again keeps them. Then Save. */
export async function reviewAndSave({ main, heading, t, step }: NewCampaign) {
  await expect(heading).toContainText(step(3));
  await main.getByRole("button", { name: t.back }).click();
  await expect(heading).toContainText(step(2));
  await main.getByRole("button", { name: t.continue }).click();
  await expect(heading).toContainText(step(3));
  await expectLoaded(main.getByRole("img", { name: fill(t.photoAlt, { animal: "Bobby" }) }));
  await expect(main.locator("dd")).toHaveText(["Bobby", t.species.dog, t.notProvided, "Surgery on a broken leg", "RM 1,500", "estimate.pdf"]);
  await main.getByRole("button", { name: t.save }).click();
}

/** The dashboard shows the new campaign first, with its photo and the status Draft. */
export async function draftOnDashboard({ page, locale, main, text, t }: NewCampaign) {
  const name = fill(t.campaignName, { animal: "Bobby" });
  await expect(page).toHaveURL(`/${locale}/shelters/demo`);
  const cards = main.locator("li");
  await expect(cards).toHaveCount(dashboardCampaigns.length + 1);
  const card = cards.first();
  await expect(card.getByRole("heading", { level: 3 })).toHaveText(name);
  await expect(card.getByText(text.Shelter.status.draft, { exact: true })).toBeVisible();
  await expectLoaded(card.locator("img"));

  // A reload keeps the Draft. A new tab does not show it.
  await page.reload();
  await expect(cards.first().getByRole("heading", { level: 3 })).toHaveText(name);
  const newTab = await page.context().newPage();
  await newTab.goto(`/${locale}/shelters/demo`);
  await expect(newTab.getByRole("main").locator("li")).toHaveCount(dashboardCampaigns.length);
  await expect(newTab.getByText(name)).toHaveCount(0);
}
