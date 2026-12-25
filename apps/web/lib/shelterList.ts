import { apiGet } from "./apiGet";

/** One approved shelter of the public list (ShelterSummary of services/api app/shelter_pages/schemas.py). */
export interface ShelterSummary {
  id: string;
  name: string;
  place: string | null;
  campaigns: number;
}

/** The public list of the approved shelters (B-75), or null when the API does not answer. */
export async function fetchShelters() {
  const list = await apiGet<ShelterSummary[]>("/shelter-pages");
  return Array.isArray(list) ? list : null;
}
