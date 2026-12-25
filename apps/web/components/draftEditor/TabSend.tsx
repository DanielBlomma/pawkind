import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import type { DraftParts } from "../../lib/draftParts";
import { useDashboard } from "../DashboardContext";
import { ReviewStatus } from "../login/ReviewStatus";
import { useSendDraft } from "./useSendDraft";

type Props = { id: string; parts: DraftParts; onBack: () => void };

/**
 * One button "Send to the moderator" for a demo draft (#3517): the demo moderator then decides. A shelter that is not
 * approved sees its review status in place of the button (B-62, B-65).
 */
export function TabSend({ id, parts, onBack }: Props) {
  const t = useTranslations("DraftEditor");
  const { send, sendingNow, failed } = useSendDraft(id, parts);
  const { canPublish, review } = useDashboard();
  return (
    <>
      {failed ? <StatusMessage tone="danger" title={t("sendError")} className="donate-error" /> : null}
      {!canPublish && review && <ReviewStatus review={review} />}
      <div className="new-campaign-actions">
        {canPublish && (
          <Button onClick={send} disabled={sendingNow}>
            {t("send")}
          </Button>
        )}
        <Button variant="secondary" onClick={onBack} disabled={sendingNow}>
          {t("backToEdit")}
        </Button>
      </div>
    </>
  );
}
