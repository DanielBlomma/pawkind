import { pdf } from "../b12-new-helpers";
import { expectSummary, next, selectPhoto } from "./newCampaignSteps";
import { expectSeen } from "./seen";
import type { State } from "./state";

const path = "/shelters/new";

/** Step 1 of the new campaign form: its errors, and a photo with its tips (B-179). */
export const newCampaignPhotoStates: State[] = [
  {
    name: "step 1 with no photo",
    path,
    act: async (page, t) => {
      await next(page, t);
      await expectSummary(page, t, t.NewCampaign.errors.photoRequired);
    },
  },
  {
    name: "step 1 with a file that is not a photo",
    path,
    act: async (page, t) => {
      await page.getByLabel(t.NewCampaign.photoLabel).setInputFiles(pdf);
      await next(page, t);
      await expectSummary(page, t, t.NewCampaign.errors.photoType);
    },
  },
  {
    name: "step 1 with a photo and its tips",
    path,
    act: async (page, t) => {
      await selectPhoto(page, t);
      await expectSeen(page.getByRole("region", { name: t.PhotoTips.title }));
    },
  },
];
