import type { QueueCampaign } from "../../lib/moderation";
import type { Done } from "./DecisionResult";
import { DecisionForm } from "./DecisionForm";

type Props = { campaign: QueueCampaign; name: string; onDone: (done: Done) => void };

/**
 * The decision about a campaign. A campaign in review without a type of help gets it at the approval, and Approve waits
 * while the translation runs (B-66). The demo queue has no translation.
 */
export function CampaignDecision({ campaign, name, onDone }: Props) {
  const needsCause = campaign.status === "in_review" && !campaign.cause;
  const pending = campaign.translation?.state === "pending";
  return <DecisionForm kind="campaign" id={campaign.id} name={name} onDone={onDone} needsCause={needsCause} pending={pending} />;
}
