import { checkParts, trimParts, type DraftParts } from "../draftParts";
import type { NewCampaign } from "../newCampaignStore";
import { readDemo, writeDemo } from "./demoStore";
import type { DemoCampaign } from "./demoTypes";

/** Keeps a new demo campaign as a Draft, the first of the list. Each action throws when the storage fails. */
export function addDemoCampaign(draft: Omit<NewCampaign, "id">): DemoCampaign {
  const data = readDemo();
  const saved: DemoCampaign = { ...draft, id: crypto.randomUUID(), status: "draft" };
  writeDemo({ ...data, campaigns: [saved, ...data.campaigns] });
  return saved;
}

/** Sends a Draft or a Rejected campaign with its text to the demo moderator: Waiting for review. */
export function sendDemoCampaign(id: string, parts: DraftParts) {
  if (Object.keys(checkParts(parts)).length > 0) throw new Error("The draft has a part that is not valid");
  const data = readDemo();
  const found = data.campaigns.find((item) => item.id === id);
  if (found?.status !== "draft" && found?.status !== "rejected") throw new Error("No campaign to send");
  const sent: DemoCampaign = { ...found, parts: trimParts(parts), status: "waiting", reason: undefined };
  writeDemo({ ...data, campaigns: data.campaigns.map((item) => (item.id === id ? sent : item)) });
}
