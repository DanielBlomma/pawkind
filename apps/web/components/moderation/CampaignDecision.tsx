import { useLocale, useTranslations } from "next-intl";

import type { Locale } from "../../i18n/routing";
import type { QueueCampaign } from "../../lib/moderation";
import { textLang } from "../../lib/moderationItem";
import type { Done } from "./DecisionResult";
import { DecisionForm } from "./DecisionForm";

type Props = { campaign: QueueCampaign; name: string; onDone: (done: Done) => void };

/**
 * The decision about a campaign. A campaign in review without a type of help gets it at the approval, and Approve waits
 * while the translation runs (B-66). The demo queue has no translation. The name keeps its language in the texts (#3389).
 * With a stored evidence file, a text asks the moderator to open it before the approval (B-156).
 */
export function CampaignDecision({ campaign, name, onDone }: Props) {
  const t = useTranslations("Moderation");
  const lang = textLang(campaign.name, useLocale() as Locale);
  const inReview = campaign.status === "in_review";
  const needsCause = inReview && !campaign.cause;
  const hasFile = campaign.evidence.some((item) => item.has_file);
  const pending = campaign.translation?.state === "pending";
  const finish = (done: Done) => onDone({ ...done, lang });
  return (
    <>
      {inReview && hasFile && <p>{t("evidenceHint")}</p>}
      <DecisionForm kind="campaign" id={campaign.id} name={name} lang={lang} onDone={finish} needsCause={needsCause} pending={pending} />
    </>
  );
}
