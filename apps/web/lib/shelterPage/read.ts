import { cache } from "react";

import { apiDown } from "../apiDown";
import { apiGet } from "../apiGet";
import type { ShelterPageData } from "./types";

/** The path segment of a shelter id. The ids "." and ".." would change the path, so they are not found. */
function segment(id: string) {
  return id === "." || id === ".." ? null : encodeURIComponent(id);
}

/** The public page of an approved shelter, "not-found", or null when the API fails. The proxy uses it. */
export async function readShelterPage(id: string) {
  const path = segment(id);
  return path ? apiGet<ShelterPageData>(`/shelter-pages/${path}`) : "not-found";
}

/** The shelter for a page. One request per render (cache), and none after the proxy got no data. */
export const fetchShelterPage = cache(async (id: string) => ((await apiDown()) ? null : readShelterPage(id)));

/** The page with each person, for a member of the shelter (the session cookie in headers). */
export async function fetchOwnShelterPage(id: string, headers?: HeadersInit) {
  const path = segment(id);
  return path ? apiGet<ShelterPageData>(`/shelters/${path}/page`, headers) : "not-found";
}

/**
 * The src of a photo for the browser. The browser cannot reach the API, so a path of the API goes through the
 * forward routes under /api (app/api/shelters and app/api/shelter-pages). A web file or a data URL stays.
 */
export function photoSrc(photo: string) {
  return photo.startsWith("/shelter-pages/") || photo.startsWith("/shelters/") ? `/api${photo}` : photo;
}
