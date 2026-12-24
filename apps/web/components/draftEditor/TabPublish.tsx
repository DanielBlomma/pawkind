import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import type { DraftParts } from "../../lib/draftParts";
import { useDashboard } from "../DashboardContext";
import { ReviewStatus } from "../login/ReviewStatus";
import { usePublishDraft } from "./usePublishDraft";

type Props = { id: string; parts: DraftParts; onBack: () => void };

/**
 * One button "Approve and publish" for a draft of the tab (#2366). The push is the approval of the shelter. A shelter
 * that is not approved sees its review status in place of the button (B-62, B-65).
 */
export function TabPublish({ id, parts, onBack }: Props) {
  const t = useTranslations("DraftEditor");
  const { publish, publishingNow, failed } = usePublishDraft(id, parts);
  const { canPublish, review } = useDashboard();
  return (
    <>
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
