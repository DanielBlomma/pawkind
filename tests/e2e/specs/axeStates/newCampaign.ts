import { expect } from "@playwright/test";

import { pdf } from "../b12-new-helpers";
import { next, summary, toFacts, toReview } from "./newCampaignSteps";
import type { State } from "./state";
import { blockStorage } from "./steps";

const path = "/shelters/new";

/** The three steps of the new campaign form, with their errors. */
export const newCampaignStates: State[] = [
  {
    name: "step 1 with no photo",
    path,
    act: async (page, t) => {
      await next(page, t);
      await expect(summary(page, t)).toContainText(t.NewCampaign.errors.photoRequired);
    },
  },
  {
    name: "step 1 with a file that is not a photo",
    path,
    act: async (page, t) => {
      await page.getByLabel(t.NewCampaign.photoLabel).setInputFiles(pdf);
      await next(page, t);
      await expect(summary(page, t)).toContainText(t.NewCampaign.errors.photoType);
    },
  },
  {
    name: "step 2 with no facts",
    path,
    act: async (page, t) => {
      await toFacts(page, t);
      await next(page, t);
      await expect(summary(page, t)).toContainText(t.NewCampaign.errors.animalNameRequired);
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
      await expect(summary(page, t)).toContainText(t.NewCampaign.errors.evidence.type);
    },
  },
  { name: "step 3, the check of the campaign", path, act: toReview },
  {
    name: "step 3 when the browser refuses the save",
    path,
    act: async (page, t) => {
      await toReview(page, t);
      await blockStorage(page);
      await page.getByRole("main").getByRole("button", { name: t.NewCampaign.save }).click();
      await expect(page.getByText(t.NewCampaign.saveError)).toBeVisible();
    },
  },
];
