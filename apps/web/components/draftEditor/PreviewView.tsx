import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { trimParts, type DraftParts } from "../../lib/draftParts";
import type { NewCampaign } from "../../lib/newCampaignStore";
import { useDashboard } from "../DashboardContext";
import { ReviewStatus } from "../login/ReviewStatus";
import { CampaignPreview } from "./CampaignPreview";
import { usePublishDraft } from "./usePublishDraft";

interface Props {
  campaign: NewCampaign;
  parts: DraftParts;
  onBack: () => void;
}

/**
 * The preview, then one button "Approve and publish" (#2366). The push on it is the approval of the shelter. A shelter
 * that is not approved sees its review status in place of the button (B-62, B-65).
 */
export function PreviewView({ campaign, parts, onBack }: Props) {
  const t = useTranslations("DraftEditor");
  const { publish, publishingNow, failed } = usePublishDraft(campaign.id);
  const { canPublish, review } = useDashboard();
  return (
    <>
      <p>{t("previewIntro")}</p>
      <p className="demo-label">{t("preview")}</p>
      <CampaignPreview campaign={campaign} parts={trimParts(parts)} />
      {failed ? <StatusMessage tone="danger" title={t("publishError")} className="donate-error" /> : null}
      {!canPublish && review && <ReviewStatus review={review} />}
      <div className="new-campaign-actions">
        {canPublish && (
          <Button onClick={() => publish(parts)} disabled={publishingNow}>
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
