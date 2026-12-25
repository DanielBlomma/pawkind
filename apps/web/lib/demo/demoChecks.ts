import { routing } from "../../i18n/routing";
import { isStoredUpdate } from "../campaignUpdates";
import { draftPartNames } from "../draftParts";
import { isNewCampaign } from "../newCampaignStore";
import { demoStatuses, type DemoCampaign, type DemoUpdate } from "./demoTypes";

type Fields = Record<string, unknown>;

const isLocale = (value: unknown) => value === undefined || routing.locales.some((locale) => locale === value);
const isText = (value: unknown) => value === undefined || typeof value === "string";

/** A real date as YYYY-MM-DD, so formatDate never throws. */
export function isDate(value: unknown) {
  const time = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(value) : NaN;
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

function isReview(item: Fields): boolean {
  const known = demoStatuses.some((status) => status === item.status);
  const locales = [item.locale, item.reasonLocale, item.factsLocale].every(isLocale);
  return known && locales && isText(item.reason);
}

/** All three text parts. A sent campaign must have them. */
function hasParts(item: Fields): boolean {
  const parts = item.parts as Fields | undefined;
  if (parts === undefined) return item.status === "draft";
  return typeof parts === "object" && parts !== null && draftPartNames.every((n) => typeof parts[n] === "string");
}

function hasFacts(item: Fields): boolean {
  const texts = [item.age, item.careNeed, item.evidenceName].every((text) => typeof text === "string");
  return texts && typeof item.target === "number" && Number.isFinite(item.target);
}

export function isDemoCampaign(value: unknown): value is DemoCampaign {
  const item = value as Fields;
  return isNewCampaign(value) && isReview(item) && hasFacts(item) && hasParts(item);
}

export function isDemoUpdate(value: unknown): value is DemoUpdate {
  const item = value as Fields;
  return isStoredUpdate(value) && isReview(item) && isDate(item.date);
}
