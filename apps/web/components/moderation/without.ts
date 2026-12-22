import type { Queue, QueueCampaign } from "../../lib/moderation";
import type { Done } from "./DecisionResult";

/** The queue without the item of the decision. */
export function without(queue: Queue, { kind, id }: Done): Queue {
  if (kind === "shelter") return { ...queue, shelters: queue.shelters.filter((item) => item.id !== id) };
  const keep = (item: QueueCampaign) => item.id !== id;
  return { ...queue, campaigns: queue.campaigns.filter(keep), reported: queue.reported.filter(keep) };
}
