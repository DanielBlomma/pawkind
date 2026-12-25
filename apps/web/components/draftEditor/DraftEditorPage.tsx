"use client";

import { useMemo, useSyncExternalStore } from "react";

import { isDemo } from "../../lib/dashboardScope";
import { ownDraftsKey, parseNewCampaigns, readStoredNewCampaigns } from "../../lib/newCampaignStore";
import { useDashboard } from "../DashboardContext";
import { DemoDraftPage } from "../demo/DemoDraftPage";
import { DraftEditor } from "./DraftEditor";
import { DraftNotFound } from "./DraftNotFound";

// The tab drafts change only by an action on this page, which then opens the dashboard. So the page does not listen.
const subscribe = () => () => {};

/** A draft of the tab of an own shelter (#2302). The server has no sessionStorage, so it renders nothing. */
function TabDraftPage({ id, shelterId }: { id: string; shelterId: string }) {
  const stored = useSyncExternalStore(subscribe, () => readStoredNewCampaigns(ownDraftsKey(shelterId)), () => undefined);
  const campaign = useMemo(() => parseNewCampaigns(stored).find((item) => item.id === id), [stored, id]);
  if (stored === undefined) return null;
  return campaign ? <DraftEditor campaign={campaign} /> : <DraftNotFound />;
}

/** Screen 6: the editor of a new campaign of the browser, or its preview. No control exists before the scripts run. */
export function DraftEditorPage({ id }: { id: string }) {
  const dashboard = useDashboard();
  return isDemo(dashboard) ? <DemoDraftPage id={id} /> : <TabDraftPage id={id} shelterId={dashboard.shelterId} />;
}
