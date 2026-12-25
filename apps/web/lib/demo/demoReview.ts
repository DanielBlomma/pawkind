import { routing } from "../../i18n/routing";
import { demoStatuses } from "./demoTypes";

/** The fields of a stored item that is not checked yet. */
export type Fields = Record<string, unknown>;

const isLocale = (value: unknown) => value === undefined || routing.locales.some((locale) => locale === value);
const isText = (value: unknown) => value === undefined || typeof value === "string";

/** A real date as YYYY-MM-DD, so formatDate never throws. */
export function isDate(value: unknown) {
  const time = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(value) : NaN;
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

/** An ISO time as toISOString writes it, so the date of the evidence never throws. */
export const isTime = (value: unknown) => typeof value === "string" && isDate(value.slice(0, 10)) && !Number.isNaN(Date.parse(value));

/** The status, the languages and the reason of a stored item. */
export function isReview(item: Fields): boolean {
  const known = demoStatuses.some((status) => status === item.status);
  const locales = [item.locale, item.reasonLocale, item.factsLocale].every(isLocale);
  return known && locales && isText(item.reason);
}
