import { apiGet } from "./apiGet";
import { sessionHeaders, type Account } from "./session";

/**
 * One step in the history of a campaign, from the provenance endpoints of the API (B-32). Only fixed fields: never an
 * email, a prompt, a text of the shelter or a reason. The API gives the oldest first.
 */
export type ProvenanceEntry = {
  type: "ai_draft" | "revision_approval" | "update_approval" | "moderator_decision";
  status: "queued" | "running" | "succeeded" | "failed" | "timed_out" | "approved" | "rejected";
  model_version: string | null;
  at: string;
  approved_by: { role: "member" | "moderator"; id: string } | null;
};

/**
 * The provenance of a campaign for the logged-in moderator or shelter member. "not-found" for an unknown campaign or
 * a campaign of another shelter (the API gives 404), null when the API does not answer or refuses.
 */
export async function fetchProvenance(account: Account, id: string) {
  const campaign = encodeURIComponent(id);
  const path =
    account.role === "moderator"
      ? `/moderation/campaigns/${campaign}/provenance`
      : `/shelters/${encodeURIComponent(account.shelter_id ?? "")}/campaigns/${campaign}/provenance`;
  return apiGet<ProvenanceEntry[]>(path, await sessionHeaders());
}
