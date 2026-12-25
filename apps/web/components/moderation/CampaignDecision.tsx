import { useLocale } from "next-intl";

import type { Locale } from "../../i18n/routing";
import type { QueueCampaign } from "../../lib/moderation";
import { textLang } from "../../lib/moderationItem";
import type { Done } from "./DecisionResult";
import { DecisionForm } from "./DecisionForm";

type Props = { campaign: QueueCampaign; name: string; onDone: (done: Done) => void };

/**
 * The decision about a campaign. A campaign in review without a type of help gets it at the approval, and Approve waits
 * while the translation runs (B-66). The demo queue has no translation. The name keeps its language in the texts (#3389).
 */
export function CampaignDecision({ campaign, name, onDone }: Props) {
  const lang = textLang(campaign.name, useLocale() as Locale);
  const needsCause = campaign.status === "in_review" && !campaign.cause;
  const pending = campaign.translation?.state === "pending";
  const finish = (done: Done) => onDone({ ...done, lang });
  return <DecisionForm kind="campaign" id={campaign.id} name={name} lang={lang} onDone={finish} needsCause={needsCause} pending={pending} />;
}
