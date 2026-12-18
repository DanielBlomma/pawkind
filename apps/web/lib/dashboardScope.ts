import { newCampaignsKey } from "./newCampaignStore";
import { demoShelterId } from "./shelterDashboard";

/**
 * The dashboard where a shelter flow started: the demo dashboard, or the dashboard of the logged-in member. The flow
 * goes back to href, its links keep query, and its new campaigns use draftsKey, so two shelters never share a draft.
 * canPublish is false while the shelter waits for review (B-62).
 */
export interface Dashboard {
  href: "/shelters" | "/shelters/demo";
  query: "" | "?dashboard=own";
  shelterId: string;
  draftsKey: string;
  canPublish: boolean;
}

export const demoDashboard: Dashboard = {
  href: "/shelters/demo",
  query: "",
  shelterId: demoShelterId,
  draftsKey: newCampaignsKey,
  canPublish: true,
};

export function ownDashboard(shelterId: string, canPublish: boolean): Dashboard {
  const draftsKey = `${newCampaignsKey}-${shelterId}`;
  return { href: "/shelters", query: "?dashboard=own", shelterId, draftsKey, canPublish };
}
