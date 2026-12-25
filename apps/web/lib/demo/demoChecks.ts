import { isStoredUpdate } from "../campaignUpdates";
import { causeValues } from "../demoTypes";
import { draftPartNames } from "../draftParts";
import { isNewCampaign } from "../newCampaignStore";
import { isDate, isReview, isText, isTime, type Fields } from "./demoReview";
import type { DemoCampaign, DemoUpdate } from "./demoTypes";

/** All three text parts. A sent campaign must have them. */
function hasParts(item: Fields): boolean {
  const parts = item.parts as Fields | undefined;
  if (parts === undefined) return item.status === "draft";
  return typeof parts === "object" && parts !== null && draftPartNames.every((n) => typeof parts[n] === "string");
}

function hasFacts(item: Fields): boolean {
  const texts = [item.age, item.careNeed, item.evidenceName].every((text) => typeof text === "string");
  const cause = item.cause === undefined || causeValues.some((value) => value === item.cause);
  const evidence = isText(item.evidenceType) && isTime(item.createdAt);
  return texts && cause && evidence && typeof item.target === "number" && Number.isFinite(item.target);
}

export function isDemoCampaign(value: unknown): value is DemoCampaign {
  const item = value as Fields;
  return isNewCampaign(value) && isReview(item) && hasFacts(item) && hasParts(item);
}

export function isDemoUpdate(value: unknown): value is DemoUpdate {
  const item = value as Fields;
  return isStoredUpdate(value) && isReview(item) && isDate(item.date);
}
