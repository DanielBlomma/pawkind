import { expect, type APIRequestContext } from "@playwright/test";

import { formatMoney } from "../../../../../apps/web/lib/money";
import { apiURL } from "../../b20t/api";
import { fill, messages, progressText } from "../../campaignText";
import type { Locale } from "./texts";

export type ApiCampaign = {
  id: string;
  raised: number;
  target: number;
  cause: string;
  name: Record<Locale, string>;
  animal: { name: string };
};

/** One campaign of the API (GET /campaigns/{id}). */
export async function apiCampaign(request: APIRequestContext, id: string) {
  const response = await request.get(`${apiURL}/campaigns/${id}`);
  expect(response.status()).toBe(200);
  return (await response.json()) as ApiCampaign;
}

/** All published campaigns of the API (GET /campaigns). */
export async function apiCampaigns(request: APIRequestContext) {
  const response = await request.get(`${apiURL}/campaigns`);
  expect(response.status()).toBe(200);
  return (await response.json()) as ApiCampaign[];
}

/** An amount in MYR, rounded to whole sen. */
export const sen = (value: number) => Math.round(value * 100) / 100;

/** The progress text and the "still needs" text that a page must show for the API amounts of a campaign. */
export function shown(locale: Locale, c: ApiCampaign) {
  const m = messages(locale);
  const amount = formatMoney(sen(c.target - c.raised), locale);
  return { progress: progressText(locale, c.raised, c.target), needs: fill(m.Sponsors.why, { cause: m.Causes[c.cause], amount }) };
}
