import type { CampaignFixture } from "../campaignTypes";
import { miloVaccines } from "./milo-vaccines";
import { bellaLegSurgery } from "./bella-leg-surgery";
import { cocoFood } from "./coco-food";
import { luckyRescue } from "./lucky-rescue";
import { oyenSterilisation } from "./oyen-sterilisation";
import { putihFood } from "./putih-food";
import { rimauEyeTreatment } from "./rimau-eye-treatment";
import { maxSterilisation } from "./max-sterilisation";

/** The demo campaigns. The sequence of this list is the sequence of the browse page. */
export const campaignFixtures: CampaignFixture[] = [
  miloVaccines,
  bellaLegSurgery,
  cocoFood,
  luckyRescue,
  oyenSterilisation,
  putihFood,
  rimauEyeTreatment,
  maxSterilisation,
];
