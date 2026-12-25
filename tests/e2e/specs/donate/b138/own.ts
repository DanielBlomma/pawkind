import { expect } from "@playwright/test";

import type { State } from "../../axeStates/state";
import type { Made } from "./campaigns";
import { memberOf, openOwn, preview } from "./steps";

/** The API campaigns of the member of a new approved shelter: the dashboard, the editor and the preview. */
export function ownStates(made: () => Made): State[] {
  const user = memberOf(made);
  return [
    {
      name: "the own dashboard with a draft, a campaign in review and a rejected campaign",
      path: "/shelters",
      user,
      act: async (page, t) => {
        const main = page.getByRole("main");
        for (const status of [t.Shelter.status.draft, t.Shelter.status.inReview, t.Shelter.status.rejected]) {
          await expect(main.getByText(status, { exact: true })).toBeVisible();
        }
      },
    },
    {
      name: "the editor of an API draft",
      path: "/shelters",
      user,
      act: async (page, t) => {
        await openOwn(page, made().draft.id);
        await expect(page.getByRole("main").getByLabel(t.DraftEditor.parts.title)).toBeEnabled();
      },
    },
    {
      name: "the preview of an API draft",
      path: "/shelters",
      user,
      act: async (page, t) => {
        await openOwn(page, made().draft.id);
        await preview(page, t);
      },
    },
    {
      name: "the send of an API draft with no photo",
      path: "/shelters",
      user,
      act: async (page, t) => {
        await openOwn(page, made().draft.id);
        await preview(page, t);
        await page.getByRole("main").getByRole("button", { name: t.DraftEditor.send }).click();
        await expect(page.getByText(t.OwnCampaign.missing.photo)).toBeVisible();
      },
    },
  ];
}
