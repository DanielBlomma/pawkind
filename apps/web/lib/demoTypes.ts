import type { Locale } from "../i18n/routing";

/** The types of the demo fixture data: the filter values, the shelters and the animals. */

export const speciesValues = ["cat", "dog", "rabbit"] as const;
export const locationValues = ["kuala-lumpur", "selangor", "penang", "johor"] as const;
export const causeValues = ["medical", "food", "sterilisation", "rescue"] as const;

export type Species = (typeof speciesValues)[number];
export type Location = (typeof locationValues)[number];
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
