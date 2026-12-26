import type { Account } from "./session";
import { demoShelter } from "./shelterDashboard";

/**
 * The dashboard where a shelter flow started: the demo dashboard, or the dashboard of the logged-in member. The flow
 * goes back to href, and its links keep query. canPublish is true only for an approved shelter (B-62). review is the
 * review status of the own shelter, and null for the demo (B-26). api is true only for an approved own shelter: it
 * saves its campaigns in the API (B-22, #2715). A shelter that is not approved keeps the new campaigns in the browser
 * tab (ownDraftsKey), and the demo keeps them in the demo store (lib/demo). review gives the place (B-66).
 */
export type Review = Pick<Account, "shelter_status" | "shelter_reason" | "shelter_place"> & Partial<Pick<Account, "shelter_name">>;

export interface Dashboard {
  href: "/shelters" | "/shelters/demo";
  query: "" | "?dashboard=own";
  shelterId: string;
  /** The name and the place of the shelter in the preview of a campaign. location: null before a member sets it. */
  shelter: { name: string; location: string | null };
  canPublish: boolean;
  api: boolean;
  review: Review | null;
}

export const demoDashboard: Dashboard = {
  href: "/shelters/demo",
  query: "",
  shelterId: demoShelter.id,
  shelter: demoShelter,
  canPublish: true,
  api: false,
  review: null,
};

export function ownDashboard(shelterId: string, review: Review): Dashboard {
  const canPublish = review.shelter_status === "approved";
  const shelter = { name: review.shelter_name ?? shelterId, location: review.shelter_place };
  return { href: "/shelters", query: "?dashboard=own", shelterId, shelter, canPublish, api: canPublish, review };
}

/** The demo dashboard sends its campaigns and updates to the demo store, never to the API (#3517). */
export const isDemo = (dashboard: Dashboard) => dashboard.href === "/shelters/demo";
