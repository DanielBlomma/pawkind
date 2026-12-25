import type { ApiCampaign } from "../apiCampaignView";
import type { CardCampaign } from "../publicCampaign";

/** A person of the team (services/api app/shelter_pages/schemas.py PersonOut). */
export interface Person {
  id: string;
  name: string;
  role: string;
  text: string;
  /** A web file for a demo photo, a path of the API for a stored photo, or a data URL in the demo tab. */
  photo: string | null;
  consent: boolean;
  demo: boolean;
}

/** The page of one shelter (ShelterPage of the API). The public page has only the persons with consent. */
export interface ShelterPageData {
  id: string;
  name: string;
  place: string | null;
  photo: string | null;
  about: string | null;
  team: Person[];
  campaigns: ApiCampaign<CardCampaign>[];
}

/** The limits of the API (schemas.py): name and role, the short text and the about text. */
export const textLimits = { name: 80, role: 80, text: 300, about: 1000 } as const;
