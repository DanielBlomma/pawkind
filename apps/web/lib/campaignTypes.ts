import type { Locale } from "../i18n/routing";
import type { Cause, LocalText } from "./demoTypes";

export interface CampaignUpdate {
  date: string;
  text: LocalText;
  /** The language of the shelter when it wrote the update in one language only (B-32), else null or absent. */
  locale?: Locale | null;
}

/** One recorded demo donation (decision #2330). The date is YYYY-MM-DD and the amount is in MYR. */
export interface DemoDonation {
  date: string;
  amount: number;
}

export interface Campaign {
  /** A stable id. The campaign page and the donation flow use it in the URL. */
  id: string;
  animalId: string;
  shelterId: string;
  name: LocalText;
  /** The care purpose: what the money pays for. */
  purpose: LocalText;
  cause: Cause;
  /** The source that verified the need. */
  verification: LocalText;
  /** The story of the animal, as the shelter wrote it. */
  story: LocalText;
  /** The progress updates of the shelter, newest first. The date is YYYY-MM-DD. */
  updates: CampaignUpdate[];
  /** The funding target in MYR. */
  target: number;
  /** The recorded demo donations, newest first. */
  donations: readonly DemoDonation[];
  /** The raised amount in MYR: always the sum of the donations. campaigns.ts calculates it; no fixture keeps it. */
  raised: number;
  /** The need has a verification source. campaigns.ts calculates it, as the API does. */
  verified: boolean;
}

/** A campaign as a fixture file gives it: without the raised amount and the verified flag, because other data give them. */
export type CampaignFixture = Omit<Campaign, "raised" | "verified">;
