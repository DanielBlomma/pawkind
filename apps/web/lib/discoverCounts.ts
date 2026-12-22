import { locationValues } from "./demoTypes";
import type { PublicView } from "./publicCampaign";

/**
 * The counts of the hero bar: all public campaigns (a campaign does not close at its target, #2827), the shelters of
 * the published campaigns, and the places of these shelters in the fixed order of locationValues.
 */
export function discoverCounts(list: PublicView[]) {
  const places = new Set(list.map(({ shelter }) => shelter.location));
  return {
    open: list.length,
    shelters: new Set(list.map(({ shelter }) => shelter.id)).size,
    places: locationValues.filter((place) => places.has(place)),
  };
}
