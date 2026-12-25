import type { QueueCampaign } from "../../lib/moderation";
import { queue } from "./queue";

/** A new editor campaign in review (B-66): the text of the shelter in en, no type of help, and its translation. */
export function kiki(translation: QueueCampaign["translation"]): QueueCampaign {
  const both = (en: string, ms: string) => (translation?.state === "ready" ? { en, ms } : { en, ms: en });
  return {
    ...queue.campaigns[0],
    id: "kiki-1a2b",
    cause: null,
    locale: "en",
    translation,
    name: both("Help Kiki", "Bantu Kiki"),
    purpose: both("A leg operation", "Pembedahan kaki"),
    story: both("Kiki is a cat.", "Kiki ialah seekor kucing."),
    duplicates: [],
  };
}

export const queueOf = (campaign: QueueCampaign) => ({ ...queue, shelters: [], reported: [], campaigns: [campaign] });
