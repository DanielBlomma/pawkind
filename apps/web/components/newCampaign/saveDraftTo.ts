import type { Locale } from "../../i18n/routing";
import type { Dashboard } from "../../lib/dashboardScope";
import { saveNewCampaign, type NewCampaign } from "../../lib/newCampaignStore";
import type { OwnError, OwnResult } from "../../lib/ownCampaign";
import { createOwnCampaign } from "../../lib/ownCampaignActions";
import { ownFacts } from "../../lib/ownCampaignMap";

export type Draft = Omit<NewCampaign, "id">;
/** "storage": the browser tab does not keep the draft. The other errors come from the API. */
export type SaveError = "storage" | OwnError;

/** The demo and a shelter that is not approved keep the draft in the tab, then the dashboard opens. */
export function keepInTab(draft: Draft, dashboard: Dashboard): { href: string } | { error: SaveError } {
  try {
    saveNewCampaign(draft, dashboard.draftsKey);
    return { href: dashboard.href };
  } catch {
    return { error: "storage" };
  }
}

/** An approved own shelter saves the draft in the API (B-22), then its editor opens. */
export async function saveInApi(draft: Draft, evidenceType: string, dashboard: Dashboard, locale: Locale) {
  const facts = ownFacts(draft, evidenceType);
  // A server action rejects when the browser cannot reach the web server.
  const result: OwnResult = await createOwnCampaign(dashboard.shelterId, locale, facts).catch(() => ({ error: "unavailable" }));
  return "error" in result ? { error: result.error } : { href: `/shelters/drafts/${result.campaign.id}${dashboard.query}` };
}
