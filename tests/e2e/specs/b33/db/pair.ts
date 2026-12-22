import { randomBytes } from "node:crypto";

import { texts } from "../../b19/login";
import { makeCampaign } from "../../b26/db/campaigns";

const t = texts.en;
/** Script text from the API. If the web runs it, window.pk is set, or the img gives a console error. */
export const story = `<script>window.pk = 1</script><img src=x onerror="window.pk = 2"> Tompok needs help ${randomBytes(4).toString("hex")}.`;

/** Two campaigns in review with the same photo hash, and the same story with other spaces and letter case (B-33). */
export function makePair() {
  const photo = randomBytes(32).toString("hex");
  const first = makeCampaign("in_review", { story, photo });
  const copy = makeCampaign("in_review", { story: `  ${story.replaceAll(" ", "   ").toUpperCase()} `, photo });
  return { first, copy };
}

/** The line of the queue that names the other campaign, a campaign in review of the demo shelter. */
export const line = (key: "story" | "photo", name: string) =>
  t.Moderation.duplicate[key].replace("{name}", name).replace("{shelter}", "Paws Haven KL").replace("{status}", t.Shelter.status.inReview);
