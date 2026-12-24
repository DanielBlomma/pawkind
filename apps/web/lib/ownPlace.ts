/**
 * Sets the place of the own shelter (PUT /shelters/{shelter_id}/place of the API, B-66) through the forward route
 * app/api/shelters/[shelter]/place. True when the API keeps it.
 */
export async function saveOwnPlace(shelterId: string, place: string): Promise<boolean> {
  try {
    const headers = { "Content-Type": "application/json" };
    const init = { method: "PUT", headers, body: JSON.stringify({ place }) };
    return (await fetch(`/api/shelters/${encodeURIComponent(shelterId)}/place`, init)).ok;
  } catch {
    return false; // No network: the API did not get the place.
  }
}
