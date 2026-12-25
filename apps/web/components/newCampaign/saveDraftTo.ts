import type { Locale } from "../../i18n/routing";
import { isDemo, type Dashboard } from "../../lib/dashboardScope";
import { addDemoCampaign } from "../../lib/demo/demoCampaigns";
import { ownDraftsKey, saveNewCampaign, type NewCampaign } from "../../lib/newCampaignStore";
import type { OwnError, OwnResult } from "../../lib/ownCampaign";
import { createOwnCampaign } from "../../lib/ownCampaignActions";
import { ownFacts } from "../../lib/ownCampaignMap";
import { uploadOwnPhoto } from "../../lib/ownPhoto";

export type Draft = Omit<NewCampaign, "id">;
/** "storage": the browser does not keep the draft. The other errors come from the API. */
export type SaveError = "storage" | OwnError;

/** The demo keeps the draft in the demo store, a shelter that is not approved in the tab. Then the dashboard opens. */
export async function keepInTab(draft: Draft, dashboard: Dashboard, locale: Locale): Promise<{ href: string } | { error: SaveError }> {
  try {
    if (isDemo(dashboard)) await addDemoCampaign(draft, locale);
    else saveNewCampaign(draft, ownDraftsKey(dashboard.shelterId));
    return { href: dashboard.href };
  } catch {
    return { error: "storage" };
  }
}

/**
 * An approved own shelter saves the draft in the API (B-22) and uploads its photo (B-66), then its editor opens. When
 * the upload fails, the editor shows the photo field, because the campaign has no photo.
 */
export async function saveInApi(draft: Draft, dashboard: Dashboard, locale: Locale) {
  const facts = ownFacts(draft);
  // A server action rejects when the browser cannot reach the web server.
  const result: OwnResult = await createOwnCampaign(dashboard.shelterId, locale, facts, undefined, draft.photoSha256).catch(() => ({ error: "unavailable" }));
  if ("error" in result) return { error: result.error };
  await uploadOwnPhoto(dashboard.shelterId, result.campaign.id, draft.photo);
  return { href: `/shelters/drafts/${result.campaign.id}${dashboard.query}` };
}
