import { expect } from "@playwright/test";

import type { State } from "../../axeStates/state";
import type { Made } from "./campaigns";
import { openPath } from "./shelters";
import { memberOf, openOwn } from "./steps";

/** More pages of the member of ownStates: the sent campaigns, the history and the team edit mode. */
export function ownPageStates(made: () => Made): State[] {
  const user = memberOf(made);
  return [
    {
      name: "the own campaign in review",
      path: "/shelters",
      user,
      act: async (page, t) => {
        await openOwn(page, made().review.id);
        await expect(page.getByRole("main").getByText(t.Shelter.status.inReview)).toBeVisible();
      },
    },
    {
      name: "the own campaign that the moderator rejected",
      path: "/shelters",
      user,
      act: async (page, t) => {
        await openOwn(page, made().rejected.id);
        await expect(page.getByRole("main").getByText(t.Shelter.status.rejected)).toBeVisible();
      },
    },
    {
      name: "the AI and approval history of a member with a decision",
      path: "/shelters",
      user,
      act: async (page, t) => {
        await openPath(page, `/provenance/${made().rejected.id}`);
        await expect(page.getByText(t.Provenance.what.moderator_decision)).toBeVisible();
      },
    },
    {
      name: "the team edit mode of the own shelter page with a new card",
      path: "/shelters",
      user,
      act: async (page, t) => {
        await openPath(page, `/shelter/${made().id}?edit=1`);
        await page.getByRole("main").getByRole("button", { name: new RegExp(`^${t.ShelterEdit.add}`) }).click();
        await expect(page.getByText(t.ShelterEdit.needName)).toBeVisible();
      },
    },
  ];
}
