"use client";

import { useMemo, useSyncExternalStore } from "react";

import { isDemo } from "../lib/dashboardScope";
import { useDemoStore } from "../lib/demo/useDemoStore";
import { ownDraftsKey, parseNewCampaigns, readStoredNewCampaigns } from "../lib/newCampaignStore";
import { useDashboard } from "./DashboardContext";
import { NewCampaignCard } from "./NewCampaignCard";

// The tab drafts change only on the pages of the form and the editor, so the dashboard reads them once.
const subscribe = () => () => {};

/** The drafts of this browser tab of an own shelter that waits for review, the newest first. */
function TabCampaignCards({ shelterId }: { shelterId: string }) {
  // The server has no sessionStorage, so it renders no new campaign. The browser then adds them.
  const stored = useSyncExternalStore(subscribe, () => readStoredNewCampaigns(ownDraftsKey(shelterId)), () => null);
  const campaigns = useMemo(() => parseNewCampaigns(stored), [stored]);
  return campaigns.map((campaign) => <NewCampaignCard key={campaign.id} campaign={campaign} />);
}

/** The campaigns of the demo store, the newest first, each with its status. */
function DemoCampaignCards() {
  const campaigns = useDemoStore()?.campaigns ?? [];
  return campaigns.map((campaign) => <NewCampaignCard key={campaign.id} campaign={campaign} />);
}

/** The new campaigns of this dashboard: of the demo store, or of the browser tab of an own shelter. */
export function NewCampaignCards() {
  const dashboard = useDashboard();
  return isDemo(dashboard) ? <DemoCampaignCards /> : <TabCampaignCards shelterId={dashboard.shelterId} />;
}
