import type { Queue, QueueCampaign } from "../../lib/moderation";
import type { Done } from "./DecisionResult";

/** The status of a campaign after the decision of the moderator. */
const statusAfter = { approve: "published", reject: "rejected" } as const;

/** The item with the new status of the decided campaign in its duplicate marks (B-33). */
function withStatus(item: QueueCampaign, id: string, status: string): QueueCampaign {
  const duplicates = item.duplicates.map((d) => (d.campaign.id === id ? { ...d, campaign: { ...d.campaign, status } } : d));
  return { ...item, duplicates };
}

/** The queue after a decision: without the decided item, and with the new status of a decided campaign in the marks. */
export function afterDecision(queue: Queue, { kind, action, id }: Done): Queue {
  if (kind === "shelter") return { ...queue, shelters: queue.shelters.filter((item) => item.id !== id) };
  const update = (items: QueueCampaign[]) => items.filter((item) => item.id !== id).map((item) => withStatus(item, id, statusAfter[action]));
  return { ...queue, campaigns: update(queue.campaigns), reported: update(queue.reported) };
}
