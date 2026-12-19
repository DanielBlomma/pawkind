import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { trimParts, type DraftParts } from "../../lib/draftParts";
import type { EditorCampaign } from "../../lib/ownCampaignMap";
import { useDashboard } from "../DashboardContext";
import { ReviewStatus } from "../login/ReviewStatus";
import { CampaignPreview } from "./CampaignPreview";
import { usePublishDraft, type OwnPublish } from "./usePublishDraft";

interface Props {
  campaign: EditorCampaign;
  parts: DraftParts;
  onBack: () => void;
  own?: OwnPublish;
}

/**
 * The preview, then one button "Approve and publish" (#2366). The push is the approval of the shelter. A shelter
 * that is not approved sees its review status in place of the button (B-62, B-65). Only a shelter that waits for
 * review reads that it can publish after the approval (B-64, #2662).
 */
export function PreviewView({ campaign, parts, onBack, own }: Props) {
  const t = useTranslations("DraftEditor");
  const { publish, publishingNow, failed } = usePublishDraft(campaign.id, parts, own);
  const { canPublish, review } = useDashboard();
  const waiting = review?.shelter_status === "waiting_for_review";
  const introKey = canPublish ? "previewIntro" : waiting ? "previewIntroWaiting" : "previewIntroOnly";
  return (
    <>
      <p>{t(introKey)}</p>
      <p className="demo-label">{t("preview")}</p>
      <CampaignPreview campaign={campaign} parts={trimParts(parts)} />
      {failed ? <StatusMessage tone="danger" title={t("publishError")} className="donate-error" /> : null}
      {!canPublish && review && <ReviewStatus review={review} />}
      <div className="new-campaign-actions">
        {canPublish && (
          <Button onClick={publish} disabled={publishingNow}>
            {t("approve")}
          </Button>
        )}
        <Button variant="secondary" onClick={onBack} disabled={publishingNow}>
          {t("backToEdit")}
        </Button>
      </div>
    </>
  );
}
