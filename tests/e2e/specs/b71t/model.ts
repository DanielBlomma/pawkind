import type { Page } from "@playwright/test";

import { type Locale, messages } from "../campaignText";

/** B-71: the web app and the API with the adoption-wait model (modelServers.ts). The other app has no model. */
const port = Number(process.env.E2E_PORT_BASE ?? 11000);
export const modelApp = `http://127.0.0.1:${port + 3}`;
const modelApi = `http://127.0.0.1:${port + 4}`;
export const locales = ["en", "ms"] as const;
export const widths = [1280, 390] as const;

/** The label text of the message file, for example "Needs extra help". */
export const labelText = (locale: Locale): string => messages(locale).Campaign.needsExtraHelp;

interface Card {
  id: string;
  cause: string;
  needs_extra_help: boolean;
}

/** The public campaigns of the model API, in the order of the API. */
export async function modelCampaigns(locale: Locale): Promise<Card[]> {
  const answer = await fetch(`${modelApi}/campaigns?locale=${locale}`);
  if (!answer.ok) throw new Error(`The model API answered ${answer.status}`);
  return answer.json();
}

/** The ids with and without the label. The model must give each of the two groups at least one campaign. */
export async function labelGroups(locale: Locale) {
  const cards = await modelCampaigns(locale);
  const labelled = cards.filter((card) => card.needs_extra_help);
  const other = cards.filter((card) => !card.needs_extra_help);
  if (!labelled.length || !other.length) throw new Error("The model must label some campaigns, not all");
  return { labelled, other };
}

/** A picture of the viewport for the proof, only when BEVIS_DIR is set. */
export async function picture(page: Page, name: string) {
  if (process.env.BEVIS_DIR) await page.screenshot({ path: `${process.env.BEVIS_DIR}/${name}.png` });
}

/** The Discover card of a campaign id. */
export const card = (page: Page, id: string) =>
  page.locator(".browse-list > li").filter({ has: page.locator(`h2 a[href$="/campaigns/${id}"]`) });
