import { isDemo, type Dashboard } from "../../lib/dashboardScope";
import { addDemoCampaign } from "../../lib/demo/demoCampaigns";
import { readDemo } from "../../lib/demo/demoStore";
import { ownDraftsKey, saveNewCampaign, type NewCampaign } from "../../lib/newCampaignStore";

/** The campaigns and the updates of the demo store (localStorage), the newest first. */
export const demoCampaigns = () => readDemo().campaigns;
export const demoUpdates = () => readDemo().updates;

/** Keeps a new campaign where the dashboard keeps it: the demo store, or the tab of an own shelter. */
export function saveDraftFor(dashboard: Dashboard, facts: Omit<NewCampaign, "id">) {
  return isDemo(dashboard) ? addDemoCampaign(facts) : saveNewCampaign(facts, ownDraftsKey(dashboard.shelterId));
}
