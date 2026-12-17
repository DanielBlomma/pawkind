import type { Page } from "@playwright/test";

import { campaignViews, type CampaignView } from "../../../../apps/web/lib/campaigns";
import { type Locale, messages } from "../campaignText";

/** The acceptance tests of the campaign page (B-8, criteria 1 to 5). */

export const locales = ["en", "ms"] as const;
export const widths = [1280, 390] as const;
export const byId = (id: string) => campaignViews.find((view) => view.campaign.id === id)!;

/** The branch of the ICU select of Campaign.imageAlt for the species, with the animal name. */
export function altText(locale: Locale, { animal }: CampaignView) {
  const source = messages(locale).Campaign.imageAlt as string;
  const branch = source.match(new RegExp(`\\b${animal.species} \\{([^{}]*\\{animal\\}[^{}]*)\\}`))![1];
  return branch.replace("{animal}", animal.name);
}

/** The headings of the page from the accessibility tree, as [level, name]. */
export async function headings(page: Page) {
  const snapshot = await page.locator("body").ariaSnapshot();
  return [...snapshot.matchAll(/heading "(.*)" \[level=(\d)\]/g)].map((match) => [Number(match[2]), match[1]] as const);
}
