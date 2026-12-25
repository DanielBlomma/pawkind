import type { Locale } from "../../i18n/routing";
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
  /** The language of the role and the text, or null when it is not known (B-148). The name is never translated. */
  locale: Locale | null;
  /** The automatic translation to the other language, or null when there is no good one. */
  translation: { role: string; text: string } | null;
}

/** The page of one shelter (ShelterPage of the API). The public page has only the persons with consent. */
export interface ShelterPageData {
  id: string;
  name: string;
  place: string | null;
  photo: string | null;
  about: string | null;
  /** The language and the automatic translation of the about text, as for a person (B-148). */
  about_locale: Locale | null;
  about_translation: string | null;
  team: Person[];
  campaigns: ApiCampaign<CardCampaign>[];
}

/** The limits of the API (schemas.py): name and role, the short text and the about text. */
export const textLimits = { name: 80, role: 80, text: 300, about: 1000 } as const;
