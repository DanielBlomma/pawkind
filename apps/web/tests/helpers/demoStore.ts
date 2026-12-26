import { isDemo, type Dashboard } from "../../lib/dashboardScope";
import { readDemo, writeDemo } from "../../lib/demo/demoStore";
import type { DemoCampaign, DemoUpdate } from "../../lib/demo/demoTypes";
import { ownDraftsKey, type NewCampaign } from "../../lib/newCampaignStore";
import { saveNewCampaign } from "../../lib/saveNewCampaign";

/** The campaigns and the updates of the demo store (localStorage), the newest first. */
export const demoCampaigns = () => readDemo().campaigns;
export const demoUpdates = () => readDemo().updates;

/** Puts one demo campaign first in the demo store at once, without the Web Lock of the actions. */
export function seedDemoCampaign(facts: Omit<NewCampaign, "id">, review: Partial<DemoCampaign> = {}): DemoCampaign {
  const data = readDemo();
  const saved: DemoCampaign = { ...facts, id: crypto.randomUUID(), status: "draft", createdAt: "2026-12-16T18:00:00.000Z", ...review };
  writeDemo({ ...data, campaigns: [saved, ...data.campaigns] });
  return saved;
}

/** Keeps a new campaign where the dashboard keeps it: the demo store, or the tab of an own shelter. */
export function saveDraftFor(dashboard: Dashboard, facts: Omit<NewCampaign, "id">) {
  return isDemo(dashboard) ? seedDemoCampaign(facts) : saveNewCampaign(facts, ownDraftsKey(dashboard.shelterId));
}

/** Puts one demo update first in the demo store at once, without the Web Lock of the actions. */
export function seedDemoUpdate(update: Omit<DemoUpdate, "id" | "status">, review: Partial<DemoUpdate> = {}): DemoUpdate {
  const data = readDemo();
  const saved: DemoUpdate = { ...update, id: crypto.randomUUID(), status: "waiting", ...review };
  writeDemo({ ...data, updates: [saved, ...data.updates] });
  return saved;
}
