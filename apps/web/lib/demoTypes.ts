import places from "../../../services/api/app/places.json" with { type: "json" };
import type { Locale } from "../i18n/routing";

/** The types of the demo fixture data: the filter values, the shelters and the animals. */

export const speciesValues = ["cat", "dog"] as const;
/** The places of a shelter: the one list of the API and the web (services/api/app/places.json, #3255). */
export const locationValues: readonly string[] = places;
export const causeValues = ["medical", "food", "sterilisation", "rescue"] as const;

export type Species = (typeof speciesValues)[number];
export type Location = string;
export type Cause = (typeof causeValues)[number];

/** A text of the story in each demo language. UI labels are in the message files, not here. */
export type LocalText = Record<Locale, string>;

export interface Shelter {
  id: string;
  name: string;
  location: Location;
}

export interface Animal {
  id: string;
  name: string;
  species: Species;
  shelterId: string;
  /** A mock drawing, not a photo of the animal. */
  image: string;
}
