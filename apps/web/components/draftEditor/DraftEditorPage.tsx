"use client";

import { useMemo, useSyncExternalStore } from "react";

import { parseNewCampaigns, readStoredNewCampaigns } from "../../lib/newCampaignStore";
import { useDashboard } from "../DashboardContext";
import { DraftEditor } from "./DraftEditor";
import { DraftNotFound } from "./DraftNotFound";
import { PublishedView } from "./PublishedView";

// The new campaigns change only by an action on this page, which then opens the dashboard. So the page does not listen.
const subscribe = () => () => {};

/**
 * Screen 6: the editor of a new campaign of this tab. The server has no sessionStorage, so it renders nothing, and no
 * control exists before the page scripts run. A published campaign shows only its preview.
 */
export function DraftEditorPage({ id }: { id: string }) {
  const { draftsKey } = useDashboard();
  const stored = useSyncExternalStore(subscribe, () => readStoredNewCampaigns(draftsKey), () => undefined);
  const campaign = useMemo(
    () => (stored === undefined ? undefined : (parseNewCampaigns(stored).find((item) => item.id === id) ?? null)),
    [stored, id],
  );
  if (campaign === undefined) return null;
  if (campaign === null) return <DraftNotFound />;
  if (campaign.status === "published" && campaign.parts) return <PublishedView campaign={campaign} parts={campaign.parts} />;
  return <DraftEditor campaign={campaign} />;
}
