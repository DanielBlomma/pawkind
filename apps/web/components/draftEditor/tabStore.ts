import type { Locale } from "../../i18n/routing";
import { isDemo, type Dashboard } from "../../lib/dashboardScope";
import { saveDemoCampaign, sendDemoCampaign } from "../../lib/demo/demoCampaigns";
import { ownDraftsKey } from "../../lib/newCampaignStore";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { saveNewCampaign } from "../../lib/saveNewCampaign";
import type { DraftText } from "./useDraftText";

/**
 * Save and send of a campaign in the browser, each in one change of the store: the demo store, or the tab of a shelter
 * that is not approved, which cannot send. All tabs of the browser share the demo store, so an unchanged text does not
 * replace the text of another tab. Each rejects when the storage fails.
 */
export function tabStore(campaign: EditorCampaign, { saved, kept, changed }: DraftText, dashboard: Dashboard, page: Locale) {
  // Each campaign of the browser has a photo; only a campaign of the API can have none.
  const draft = { ...campaign, photo: campaign.photo ?? "" };
  const locale = campaign.locale ?? page;
  const saveInTab = async () =>
    saveNewCampaign({ ...draft, parts: kept, locale: kept && locale }, ownDraftsKey(dashboard.shelterId));
  return {
    save: () => (isDemo(dashboard) ? saveDemoCampaign(draft, changed ? saved : undefined, locale) : saveInTab()),
    send: () => sendDemoCampaign(draft, saved, locale),
  };
}
