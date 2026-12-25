import { expect } from "@playwright/test";

import { pdf } from "../b12-new-helpers";
import { expectSummary, next, toFacts } from "./newCampaignSteps";
import type { State } from "./state";
import { blockStorage } from "./steps";
import { toReview } from "./toReview";

const path = "/shelters/new";

/** Steps 2 and 3 of the new campaign form, with their errors. newCampaignPhoto.ts has step 1. */
export const newCampaignStates: State[] = [
  {
    name: "step 2 with no facts",
    path,
    act: async (page, t) => {
      await toFacts(page, t);
      await next(page, t);
      await expectSummary(page, t, t.NewCampaign.errors.animalNameRequired);
    },
  },
  {
    name: "step 2 with a wrong target and a wrong evidence file",
    path,
    act: async (page, t) => {
      await toFacts(page, t);
      await page.getByLabel(t.NewCampaign.targetLabel).fill("1,5");
      await page.getByLabel(t.NewCampaign.evidenceLabel).setInputFiles({ ...pdf, name: "a.txt", mimeType: "text/plain" });
      await next(page, t);
      await expectSummary(page, t, t.NewCampaign.errors.evidence.type);
    },
  },
  { name: "step 3, the check of the campaign", path, act: toReview },
  {
    name: "step 3 when the browser refuses the automatic save",
    path,
    act: async (page, t) => {
      await toReview(page, t);
      await blockStorage(page);
      await page.getByRole("main").getByLabel(t.DraftEditor.parts.title).fill("Luna");
      await expect(page.getByText(t.DraftEditor.saveStatus.failed)).toBeVisible();
    },
  },
];
