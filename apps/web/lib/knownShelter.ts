import { routing } from "../i18n/routing";
import { fetchShelterPage } from "./shelterPage/read";

// The shelter id of a public shelter page path such as /ms/shelter/{id} (B-75).
const shelterPath = new RegExp(`^/(?:${routing.locales.join("|")})/shelter/([^/]+)/?$`);

/**
 * False when the path is a shelter page with no approved shelter: a waiting, rejected or unknown shelter. When the
 * API fails, the shelter counts as known, so the page shows its load error. A bad encoding is an unknown shelter.
 */
export async function isKnownShelterPath(pathname: string) {
  const [, encodedId] = shelterPath.exec(pathname) ?? [];
  if (encodedId === undefined) return true;
  let id: string;
  try {
    id = decodeURIComponent(encodedId);
  } catch {
    return false;
  }
  return (await fetchShelterPage(id)) !== "not-found";
}
