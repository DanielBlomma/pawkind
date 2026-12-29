import { apiGet } from "./apiGet";
import { sessionHeaders } from "./session";
import type { TextSource } from "./translationState";

/** A text in each language of the app, as the API gives it. */
export type LocalText = { en: string; ms: string };

export interface DonorDonation {
  reference: string;
  /** The slug of the campaign. */
  campaign_id: string;
  campaign_name: LocalText;
  /** MYR, simulated (#2107). */
  amount: number;
  created_at: string;
}

/** A published campaign with a donation or a follow of the donor, and its newest progress update or null. */
export interface DonorCampaign extends TextSource {
  id: string;
  name: LocalText;
  animal: { name: string };
  followed: boolean;
  newest_update: { date: string; text: LocalText; locale: "en" | "ms" | null } | null;
}

/** The page "My animals" (GET /donor/animals, B-119): only the data of the logged-in donor. */
export interface MyAnimals {
  /** Newest first. */
  donations: DonorDonation[];
  campaigns: DonorCampaign[];
}

/** The data of "My animals" with the session of this request, or null when the API fails or refuses. */
export async function fetchMyAnimals(): Promise<MyAnimals | null> {
  const data = await apiGet<MyAnimals>("/donor/animals", await sessionHeaders());
  return data && data !== "not-found" && Array.isArray(data.donations) && Array.isArray(data.campaigns) ? data : null;
}
