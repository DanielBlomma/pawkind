import { expect, type Page } from "@playwright/test";

import type { State } from "../../axeStates/state";
import { moderator as user } from "../../axeStates/users";
import type { Made } from "./campaigns";

/** The queue item with this text. Its controls work after the hydration (#2413). */
export async function itemOf(page: Page, text: string) {
  const item = page.locator("li.moderation-item").filter({ hasText: text });
  await expect(item.getByRole("button").first()).toBeEnabled();
  return item;
}

/** The moderator with the campaign in review of a test shelter: the errors of a decision. */
export function reviewStates(made: () => Made): State[] {
  return [
    {
      name: "an approve of a campaign in review with no type of help",
      path: "/moderation",
      user,
      act: async (page, t) => {
        const item = await itemOf(page, made().review.name);
        await item.getByRole("button", { name: t.Moderation.approve, exact: true }).click();
        await expect(item.getByText(t.Moderation.errors.cause)).toBeVisible();
      },
    },
    {
      name: "a reject of a campaign in review with no reason",
      path: "/moderation",
      user,
      act: async (page, t) => {
        const item = await itemOf(page, made().review.name);
        await item.getByRole("button", { name: t.Moderation.reject, exact: true }).click();
        await expect(item.getByText(t.Moderation.reasonEmpty)).toBeVisible();
      },
    },
  ];
}
