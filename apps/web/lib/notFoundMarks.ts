import type { NextRequest } from "next/server";

import { isKnownCampaignPath } from "./knownCampaign";
import { isKnownShelterPath } from "./knownShelter";
import { campaignNotFoundHeader, shelterNotFoundHeader } from "./not-found";

/**
 * The request headers with the not-found marks of the proxy: an unknown campaign, or a shelter with no public page
 * (B-75). Only the proxy sets a mark, so a mark from the browser does not count. A server action (for example a
 * report, B-26) gets its own answer: the not-found page would give the action call a 404 in place of its result.
 */
export async function withNotFoundMarks(request: NextRequest): Promise<Headers> {
  const headers = new Headers(request.headers);
  headers.delete(campaignNotFoundHeader);
  headers.delete(shelterNotFoundHeader);
  if (request.method === "POST" && request.headers.has("next-action")) return headers;
  const path = request.nextUrl.pathname;
  if (!(await isKnownCampaignPath(path))) headers.set(campaignNotFoundHeader, "1");
  if (!(await isKnownShelterPath(path))) headers.set(shelterNotFoundHeader, "1");
  return headers;
}
