import { expect, type Page } from "@playwright/test";

import type { State, Texts } from "./state";

const path = "/moderation/demo";

/** The item of the demo queue with this heading. */
function item(page: Page, name: string) {
  return page.locator("li.moderation-item").filter({ has: page.getByRole("heading", { level: 3, name, exact: true }) });
}

/** The moderator demo queue: a reject with no reason, and the queue after each decision. */
export const moderationStates: State[] = [
  {
    name: "a reject with no reason",
    path,
    act: async (page, t) => {
      await item(page, t.ModerationDemo.newShelter).getByRole("button", { name: t.Moderation.reject }).click();
      await expect(page.getByRole("alert").filter({ hasText: t.Moderation.reasonEmpty })).toBeVisible();
    },
  },
  {
    name: "the queue after each decision",
    path,
    act: async (page, t: Texts) => {
      const d = t.ModerationDemo;
      await item(page, d.newShelter).getByRole("button", { name: t.Moderation.approve }).click();
      const review = item(page, d.review.name);
      await review.getByLabel(t.Moderation.reasonLabel).fill("The quote of the vet is missing.");
      await review.getByRole("button", { name: t.Moderation.reject }).click();
      await item(page, d.reported.name).getByRole("button", { name: t.Moderation.approve }).click();
      await expect(page.locator("li.moderation-item")).toHaveCount(0);
      await expect(page.getByRole("main").getByRole("status")).not.toBeEmpty();
    },
  },
];
