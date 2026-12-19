import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { trimParts, type DraftParts } from "../../lib/draftParts";
import type { NewCampaign } from "../../lib/newCampaignStore";
import { useDashboard } from "../DashboardContext";
import { WaitingForReview } from "../login/WaitingForReview";
import { CampaignPreview } from "./CampaignPreview";
import { usePublishDraft } from "./usePublishDraft";

interface Props {
  campaign: NewCampaign;
  parts: DraftParts;
  onBack: () => void;
}

/**
 * The preview, then one button "Approve and publish" (#2366). The push on it is the approval of the shelter. A shelter
 * that waits for review sees why it cannot publish yet, in place of the button (B-62), and an intro without "publish it"
 * (B-64).
 */
export function PreviewView({ campaign, parts, onBack }: Props) {
  const t = useTranslations("DraftEditor");
  const { publish, publishingNow, failed } = usePublishDraft(campaign.id);
  const { canPublish } = useDashboard();
  return (
    <>
      <p>{t(canPublish ? "previewIntro" : "previewIntroWaiting")}</p>
      <p className="demo-label">{t("preview")}</p>
      <CampaignPreview campaign={campaign} parts={trimParts(parts)} />
      {failed ? <StatusMessage tone="danger" title={t("publishError")} className="donate-error" /> : null}
      {!canPublish && <WaitingForReview />}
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
