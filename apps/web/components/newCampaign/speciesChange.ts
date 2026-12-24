import { flushSync } from "react-dom";

import type { NewCampaignSpecies } from "../../lib/campaignSpecies";
import type { FactsInput } from "../../lib/newCampaign";
import type { Errors } from "./types";

/** The facts with this type ("" for no type). */
export const withSpecies = (species: NewCampaignSpecies | "") => (facts: FactsInput) => ({ ...facts, species });

/** The errors without the error of the type. */
export const withoutSpecies = (errors: Errors) => Object.fromEntries(Object.entries(errors).filter(([key]) => key !== "species"));

/** Makes the change at once. When the focused element goes with the change, the radio of the type gets the focus. */
export function keepFocus(species: NewCampaignSpecies, change: () => void) {
  const focused = document.activeElement;
  flushSync(change);
  if (focused && !focused.isConnected) document.querySelector<HTMLElement>(`input[name="species"][value="${species}"]`)?.focus();
}
