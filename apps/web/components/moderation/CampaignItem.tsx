import { useLocale, useTranslations } from "next-intl";
import { useContext } from "react";

import type { Locale } from "../../i18n/routing";
import { localText, type QueueCampaign } from "../../lib/moderation";
import { textLang } from "../../lib/moderationItem";
import { CampaignFacts } from "./CampaignFacts";
import type { Done } from "./DecisionResult";
import { CampaignDecision } from "./CampaignDecision";
import { Duplicates } from "./Duplicates";
import { EvidenceList } from "./EvidenceList";
import { HistoryLink } from "./HistoryLink";
import { ProvenanceLink } from "../provenance/ProvenanceLink";
import { QueueDemo } from "./queueDemo";
import { Reports } from "./Reports";

type Props = { campaign: QueueCampaign; reported: boolean; onDone: (done: Done) => void };

/** A campaign in review or a reported one: its type, facts and evidence, the reports and the decision. */
export function CampaignItem({ campaign, reported, onDone }: Props) {
  const t = useTranslations("Moderation");
  const locale = useLocale() as Locale;
  const demo = useContext(QueueDemo);
  const name = localText(campaign.name, locale) || campaign.id;
  return (
    <li className="pk-card moderation-item">
      <h3 lang={textLang(campaign.name, locale)}>{name}</h3>
      <p className="moderation-type">{t(reported ? "type.reported" : "type.campaign")}</p>
      {reported && <Reports reports={campaign.reports} />}
      <Duplicates duplicates={campaign.duplicates} />
      <h4>{t("evidenceTitle")}</h4>
      <CampaignFacts campaign={campaign} />
      <EvidenceList campaign={campaign} name={name} />
      <HistoryLink kind="campaign" id={campaign.id} name={name} />
      {!demo && <ProvenanceLink id={campaign.id} name={name} />}
      <HistoryLink kind="shelter" id={campaign.shelter.id} name={campaign.shelter.name} text="shelterHistoryLink" />
      {reported && !demo && <p>{t("reportedHint")}</p>}
      <CampaignDecision campaign={campaign} name={name} onDone={onDone} />
    </li>
  );
}
