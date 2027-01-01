import type { Locale } from "../../i18n/routing";
import { isDemo, type Dashboard } from "../../lib/dashboardScope";
import { saveDemoCampaign, sendDemoCampaign } from "../../lib/demo/demoCampaigns";
import { keepUnsaved } from "../../lib/demo/unsavedDemo";
import { ownDraftsKey } from "../../lib/newCampaignStore";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import type { NewDraft } from "../../lib/pendingRecord";
import { saveNewCampaign } from "../../lib/saveNewCampaign";
import type { DraftText } from "./useDraftText";

/**
 * Save and send of a campaign in the browser, each in one change of the store: the demo store, or the tab of a shelter
 * that is not approved, which cannot send. isNew: step 3 of the form. Each rejects when the storage fails.
 * keepUnsaved: the tab keeps a new demo campaign for a reload (B-196). True when it did.
 */
export function tabStore(campaign: EditorCampaign, isNew: boolean, dashboard: Dashboard, page: Locale) {
  // Each campaign of the browser has a photo; only a campaign of the API can have none.
  const draft = { ...campaign, photo: campaign.photo ?? "", isNew };
  const locale = campaign.locale ?? page;
  const saveInTab = async ({ kept }: DraftText) =>
    saveNewCampaign({ ...draft, parts: kept, locale: kept && locale }, ownDraftsKey(dashboard.shelterId));
  return {
    save: (text: DraftText, old: () => boolean) =>
      isDemo(dashboard) ? saveDemoCampaign(draft, text.kept, locale, old) : saveInTab(text),
    keepUnsaved: (text: DraftText, facts?: NewDraft) => isNew && isDemo(dashboard) && keepUnsaved({ ...campaign, ...facts }, text),
    send: (text: DraftText) => sendDemoCampaign(draft, text.saved, locale),
  };
}

export type TabStore = ReturnType<typeof tabStore>;
