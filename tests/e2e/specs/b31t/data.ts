import { expect, type APIRequestContext } from "@playwright/test";

import en from "../../../../apps/web/messages/en.json" with { type: "json" };
import ms from "../../../../apps/web/messages/ms.json" with { type: "json" };
import { apiURL } from "../b20t/api";

/** The message files of the web app: the tests read the texts from them. */
export const messages = { en, ms };
export type Locale = keyof typeof messages;
type Cause = keyof typeof en.Causes;

export type Campaign = {
  id: string;
  cause: Cause;
  verified: boolean;
  raised: number;
  target: number;
  name: Record<Locale, string>;
};

/** The published campaigns of GET /campaigns of the API, in the API sequence. */
export async function apiCampaigns(request: APIRequestContext) {
  const response = await request.get(`${apiURL}/campaigns`);
  expect(response.status()).toBe(200);
  return (await response.json()) as Campaign[];
}

/** The campaigns that a sponsor can select: each one that still needs money. */
export const eligible = (list: Campaign[], cause: string) =>
  list.filter((c) => c.raised < c.target && (cause === "" || c.cause === cause));

/** The remaining need in RM, in whole sen. */
export const need = (c: Campaign) => Math.round((c.target - c.raised) * 100) / 100;

/** RM as the app shows it (memory #2165), with a normal space. */
export const money = (amount: number, locale: Locale) =>
  new Intl.NumberFormat(`${locale}-MY`, { style: "currency", currency: "MYR", trailingZeroDisplay: "stripIfInteger" })
    .format(amount)
    .replace(/\s/g, " ");

/** The public raised amount of each published campaign in the API, by campaign id. */
export const raisedById = async (request: APIRequestContext) =>
  Object.fromEntries((await apiCampaigns(request)).map((c) => [c.id, c.raised]));
