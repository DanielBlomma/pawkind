import { isStoredUpdate } from "../campaignUpdates";
import { causeValues } from "../demoTypes";
import { isNewCampaign } from "../newCampaignStore";
import { isDate, isReview, isText, isTime, type Fields } from "./demoReview";
import type { DemoCampaign, DemoUpdate } from "./demoTypes";

/** A sent campaign must have its text. isNewCampaign checks the parts. */
const hasParts = (item: Fields) => item.parts !== undefined || item.status === "draft";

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
