import { newCampaignsKey } from "./newCampaignStore";
import { demoShelterId } from "./shelterDashboard";

/**
 * The dashboard where a shelter flow started: the demo dashboard, or the dashboard of the logged-in member. The flow
 * goes back to href, its links keep query, and its new campaigns use draftsKey, so two shelters never share a draft.
 */
export interface Dashboard {
  href: "/shelters" | "/shelters/demo";
  query: "" | "?dashboard=own";
  shelterId: string;
  draftsKey: string;
}

export const demoDashboard: Dashboard = {
  href: "/shelters/demo",
  query: "",
  shelterId: demoShelterId,
  draftsKey: newCampaignsKey,
};

export function ownDashboard(shelterId: string): Dashboard {
  return { href: "/shelters", query: "?dashboard=own", shelterId, draftsKey: `${newCampaignsKey}-${shelterId}` };
}
