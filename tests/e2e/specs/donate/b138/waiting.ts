import { expect, type Page } from "@playwright/test";

import { toReview } from "../../axeStates/newCampaignSteps";
import type { State } from "../../axeStates/state";
import { moderator } from "../../axeStates/users";
import { draftId, saveNewCampaigns } from "../../b13-seed";
import type { Account } from "../../b19/accounts";
import { itemOf } from "./review";
import { memberOf, preview } from "./steps";

type Shelter = Account & { id: string; name: string };

/** A shelter that waits for review: its dashboard, its new campaign and the preview of its draft in the tab. */
export function waitingStates(shelter: () => Shelter): State[] {
  const user = memberOf(shelter);
  const withDraft = async (page: Page) => {
    await user(page);
    await saveNewCampaigns(page, `pawkind-new-campaigns-${shelter().id}`);
  };
  return [
    {
      name: "the dashboard of a shelter that waits for review",
      path: "/shelters",
      user,
      act: (page, t) => expect(page.getByText(t.Shelter.waitingText)).toBeVisible(),
    },
    { name: "the new campaign of a waiting shelter, step 3", path: "/shelters/new?dashboard=own", user, act: toReview },
    {
      name: "the preview of a draft of a waiting shelter",
      path: `/shelters/drafts/${draftId}?dashboard=own`,
      user: withDraft,
      act: async (page, t) => {
        await preview(page, t);
        await expect(page.getByText(t.DraftEditor.previewIntroWaiting)).toBeVisible();
      },
    },
    {
      name: "a reject of a waiting shelter with no reason",
      path: "/moderation",
      user: moderator,
      act: async (page, t) => {
        const item = await itemOf(page, shelter().name);
        await item.getByRole("button", { name: t.Moderation.reject, exact: true }).click();
        await expect(item.getByText(t.Moderation.reasonEmpty)).toBeVisible();
      },
    },
  ];
}
