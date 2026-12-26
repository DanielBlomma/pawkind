import { expect } from "@playwright/test";

import { expectSummary, next, sendFacts, toFacts } from "./newCampaignSteps";
import type { State } from "./state";
import { breakActions } from "./steps";
import { memberOf } from "./users";

export const user = memberOf("paws-haven-kl");
const form = "/shelters/new?dashboard=own";

/** The pages of a member of an approved seed shelter that change no shared data: the dashboard and the forms. */
export const memberStates: State[] = [
  {
    name: "the own dashboard of an approved shelter",
    path: "/shelters",
    user,
    act: (page, t) => expect(page.getByText(t.Shelter.approvedText)).toBeVisible(),
  },
  {
    name: "the own new campaign, step 1",
    path: form,
    user,
    act: async (page, t) => {
      const main = page.getByRole("main");
      await expect(main.getByLabel(t.NewCampaign.photoLabel)).toBeVisible();
      await expect(main.getByRole("link", { name: t.NewCampaign.cancel })).toHaveAttribute("href", /^\/(en|ms)\/shelters$/);
    },
  },
  {
    name: "the own new campaign, step 2 with no facts",
    path: form,
    user,
    act: async (page, t) => {
      await toFacts(page, t);
      await next(page, t);
      await expectSummary(page, t, t.NewCampaign.errors.animalNameRequired);
    },
  },
  {
    name: "the own new campaign, step 2 when the API does not make the draft",
    path: form,
    user,
    act: async (page, t) => {
      await breakActions(page, /\/shelters\/new\?/);
      await sendFacts(page, t);
      await expect(page.getByText(t.OwnCampaign.unavailable)).toBeVisible();
    },
  },
  {
    name: "a campaign that the own shelter does not have",
    path: "/shelters/drafts/no-such-draft?dashboard=own",
    user,
    act: (page, t) => expect(page.getByText(t.OwnCampaign.notFoundText)).toBeVisible(),
  },
];
