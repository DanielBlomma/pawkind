import type { Account } from "../account";
import { demoShelterId } from "../shelterDashboard";

export type EditMode = "api" | "demo" | null;

/**
 * Who edits the page (#2749). ?edit=1: only a member of this approved shelter, and the changes go to the API.
 * ?edit=demo: the demo shelter for each visitor except a donor, as /shelters/demo (B-119); the changes stay in the
 * tab. Each other visitor gets the public page with no edit controls.
 */
export function editMode(edit: unknown, shelter: string, account: Account | null): EditMode {
  const member = account?.role === "shelter_member" && account.shelter_status === "approved";
  if (edit === "1" && member && account.shelter_id === shelter) return "api";
  if (edit === "demo" && shelter === demoShelterId && account?.role !== "donor") return "demo";
  return null;
}
