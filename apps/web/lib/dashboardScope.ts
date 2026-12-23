import { newCampaignsKey } from "./newCampaignStore";
import type { Account } from "./session";
import { demoShelterId } from "./shelterDashboard";

/**
 * The dashboard where a shelter flow started: the demo dashboard, or the dashboard of the logged-in member. The flow
 * goes back to href, its links keep query, and its new campaigns use draftsKey, so two shelters never share a draft.
 * canPublish is true only for an approved shelter (B-62). review is the review status of the own shelter, and null for
 * the demo (B-26). api is true only for an approved own shelter: it saves its campaigns in the API (B-22, #2715). The
 * demo and a shelter that is not approved keep the new campaigns in the browser tab. review gives the place (B-66).
 */
export type Review = Pick<Account, "shelter_status" | "shelter_reason" | "shelter_place">;

export interface Dashboard {
  href: "/shelters" | "/shelters/demo";
  query: "" | "?dashboard=own";
  shelterId: string;
  draftsKey: string;
  canPublish: boolean;
  api: boolean;
  review: Review | null;
}

export const demoDashboard: Dashboard = {
  href: "/shelters/demo",
  query: "",
  shelterId: demoShelterId,
  draftsKey: newCampaignsKey,
  canPublish: true,
  api: false,
  review: null,
};

export function ownDashboard(shelterId: string, review: Review): Dashboard {
  const draftsKey = `${newCampaignsKey}-${shelterId}`;
  const canPublish = review.shelter_status === "approved";
  return { href: "/shelters", query: "?dashboard=own", shelterId, draftsKey, canPublish, api: canPublish, review };
}
