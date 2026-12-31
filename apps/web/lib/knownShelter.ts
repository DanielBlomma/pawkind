import { routing } from "../i18n/routing";
import { pathState, type PathState } from "./pathState";
import { readShelterPage } from "./shelterPage/read";

// The shelter id of a public shelter page path such as /ms/shelter/{id} (B-75).
const shelterPath = new RegExp(`^/(?:${routing.locales.join("|")})/shelter/([^/]+)/?$`);

/**
 * "not-found" when the path is a shelter page with no approved shelter: a waiting, rejected or unknown shelter. When the
 * API fails, the page shows its load error. A bad encoding is an unknown shelter. All other paths are known.
 */
export async function shelterPathState(pathname: string): Promise<PathState> {
  const [, encodedId] = shelterPath.exec(pathname) ?? [];
  if (encodedId === undefined) return "known";
  let id: string;
  try {
    id = decodeURIComponent(encodedId);
  } catch {
    return "not-found";
  }
  return pathState(await readShelterPage(id));
}
