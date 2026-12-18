"use client";

import { useMemo, useSyncExternalStore } from "react";

import { parseNewCampaigns, readStoredNewCampaigns } from "../lib/newCampaignStore";
import { useDashboard } from "./DashboardContext";
import { NewCampaignCard } from "./NewCampaignCard";

// The new campaigns change only on the pages of the form and the editor, so the dashboard reads them once.
const subscribe = () => () => {};

/** The new campaigns of this browser tab and of this dashboard (its draftsKey), the newest first. */
export function NewCampaignCards() {
  const { draftsKey } = useDashboard();
  // The server has no sessionStorage, so it renders no new campaign. The browser then adds them.
  const stored = useSyncExternalStore(subscribe, () => readStoredNewCampaigns(draftsKey), () => null);
  const campaigns = useMemo(() => parseNewCampaigns(stored), [stored]);
  return campaigns.map((campaign) => <NewCampaignCard key={campaign.id} campaign={campaign} />);
}
