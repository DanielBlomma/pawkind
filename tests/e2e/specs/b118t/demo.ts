import { expect, type Page } from "@playwright/test";

import { texts, type Loc } from "../b19/login";

export const widths = [1280, 390];

/** The headings of the three demo items with a decision. */
export function names(locale: Loc) {
  const d = texts[locale].ModerationDemo;
  return [d.newShelter, d.review.name, d.reported.name];
}

/** The demo queue in the locale: the Demo label, the intro, the three items and the flagged session with its reason. */
export async function expectDemo(page: Page, locale: Loc) {
  const t = texts[locale];
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText(t.Moderation.title);
  await expect(main.locator(".demo-label")).toBeVisible();
  await expect(main.locator(".demo-label")).toHaveText(t.Shelter.demoLabel);
  await expect(main.getByText(t.ModerationDemo.intro)).toBeVisible();
  await expect(main.locator("li.moderation-item h3")).toHaveText(names(locale));
  const types = t.Moderation.type;
  await expect(main.locator(".moderation-type")).toHaveText([types.shelter, types.campaign, types.reported]);
  for (const part of await main.locator("li.moderation-item :is(h3, .moderation-type)").all()) {
    await expect(part).toBeVisible();
  }
  const flagged = main.locator("li.moderation-flagged");
  await expect(flagged.locator("h3")).toHaveText(t.Moderation.flagged.session.replace("{session}", "demo-7f3a"));
  await expect(flagged.getByText(t.ModerationDemo.flaggedReason)).toBeVisible();
  // The controls work after the hydration (#2413).
  await expect(main.locator("li.moderation-item button").first()).toBeEnabled();
}
