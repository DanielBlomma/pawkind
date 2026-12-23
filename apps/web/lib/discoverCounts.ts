import type { PublicView } from "./publicCampaign";
import type { ShelterSummary } from "./shelterList";
import { shelterPlaces } from "./shelterMap";

/**
 * The counts of the hero bar: all public campaigns (a campaign does not close at its target, #2827), and the
 * approved shelters of the public list with their places in the order of the place table, the same list as the map.
 * Null when the API did not give one of the two lists.
 */
export function discoverCounts(list: PublicView[] | null, shelters: ShelterSummary[] | null) {
  if (!list || !shelters) return null;
  return { open: list.length, shelters: shelters.length, places: shelterPlaces(shelters) };
}
