import type { NextRequest } from "next/server";

import { apiDownHeader } from "./apiDown";
import { campaignPathState } from "./knownCampaign";
import { shelterPathState } from "./knownShelter";
import { campaignNotFoundHeader, shelterNotFoundHeader } from "./not-found";

/** The update page shows no campaign of the API. Its account check needs the full limit, so it gets no apiDown mark. */
const updatePage = /^\/[^/]+\/campaigns\/[^/]+\/update\/?$/;

/**
 * The request headers with the not-found marks of the proxy: an unknown campaign, or a shelter with no public page
 * (B-75). When the API failed, they have the mark of lib/apiDown.ts, so the page does not wait again (B-228). Only the
 * proxy sets a mark, so a mark from the browser does not count. A server action (for example a report, B-26) gets its own
 * answer: the not-found page would give the action call a 404 in place of its result.
 */
export async function withNotFoundMarks(request: NextRequest): Promise<Headers> {
  const headers = new Headers(request.headers);
  headers.delete(campaignNotFoundHeader);
  headers.delete(shelterNotFoundHeader);
  headers.delete(apiDownHeader);
  if (request.method === "POST" && request.headers.has("next-action")) return headers;
  const path = request.nextUrl.pathname;
  const campaign = await campaignPathState(path);
  const shelter = await shelterPathState(path);
  if (campaign === "not-found") headers.set(campaignNotFoundHeader, "1");
  if (shelter === "not-found") headers.set(shelterNotFoundHeader, "1");
  const failed = campaign === "no-answer" || shelter === "no-answer";
  if (failed && !updatePage.test(path)) headers.set(apiDownHeader, "1");
  return headers;
}
