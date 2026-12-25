import { expect, type Page } from "@playwright/test";

import { decision } from "../b26/moderator";
import { texts, type Loc } from "../b19/login";
import { shot } from "./shots";

/** Approve the shelter, Reject the review campaign with a too long reason, Approve the reported one. */
export async function decideAll(page: Page, locale: Loc, proof = false) {
  const m = texts[locale].Moderation;
  const d = texts[locale].ModerationDemo;
  const main = page.getByRole("main");
  const status = main.getByRole("status");
  await decision(page, d.newShelter, locale).approve.click();
  await expect(status).toHaveText(m.done.shelter.approve.replace("<n>{name}</n>", d.newShelter));
  await expect(main.locator("li.moderation-item")).toHaveCount(2);

  const review = decision(page, d.review.name, locale);
  await review.reason.fill("The quote of the vet is missing. ".repeat(20).slice(0, 600));
  // The limit of the real queue.
  expect(await review.reason.inputValue()).toHaveLength(500);
  await review.reject.click();
  await expect(status).toHaveText(m.done.campaign.reject.replace("<n>{name}</n>", d.review.name));
  if (proof) await shot(page, "k3", locale);

  await decision(page, d.reported.name, locale).approve.click();
  await expect(status).toHaveText(m.done.campaign.approve.replace("<n>{name}</n>", d.reported.name));
  // No item and no group heading; the flagged session has no decision (B-72) and stays.
  await expect(main.locator("li.moderation-item")).toHaveCount(0);
  await expect(main.locator("#moderation-shelters, #moderation-campaigns, #moderation-reported")).toHaveCount(0);
  await expect(main.locator("li.moderation-flagged").getByText(d.flaggedReason)).toBeVisible();
}
