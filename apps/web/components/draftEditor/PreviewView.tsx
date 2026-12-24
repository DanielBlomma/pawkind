import { useTranslations } from "next-intl";

import { trimParts, type DraftParts } from "../../lib/draftParts";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { useDashboard } from "../DashboardContext";
import { CampaignPreview } from "./CampaignPreview";
import { OwnSend, type OwnPublish } from "./OwnSend";
import { TabPublish } from "./TabPublish";

interface Props {
  campaign: EditorCampaign;
  parts: DraftParts;
  onBack: () => void;
  own?: OwnPublish;
}

/**
 * The preview, then "Approve and publish" of a draft of the tab (TabPublish), or "Send to the moderator" of an approved
 * own shelter (OwnSend, B-66). Only a shelter that waits for review reads that it can publish after the approval (B-64,
 * #2662).
 */
export function PreviewView({ campaign, parts, onBack, own }: Props) {
  const t = useTranslations("DraftEditor");
  const { canPublish, review } = useDashboard();
  const waiting = review?.shelter_status === "waiting_for_review";
  const introKey = own ? "previewIntroSend" : canPublish ? "previewIntro" : waiting ? "previewIntroWaiting" : "previewIntroOnly";
  return (
    <>
      <p>{t(introKey)}</p>
      <p className="demo-label">{t("preview")}</p>
      <CampaignPreview campaign={campaign} parts={trimParts(parts)} />
      {own ? <OwnSend own={own} onBack={onBack} /> : <TabPublish id={campaign.id} parts={parts} onBack={onBack} />}
    </>
  );
}
