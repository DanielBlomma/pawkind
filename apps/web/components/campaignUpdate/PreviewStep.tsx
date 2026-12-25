import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import type { StoredUpdate } from "../../lib/campaignUpdates";
import { useDashboard } from "../DashboardContext";
import { UpdateItem } from "../UpdateItem";
import { usePublish } from "./usePublish";

interface Props {
  update: Omit<StoredUpdate, "id">;
  onChange: () => void;
}

/**
 * Step 2: the update as donors see it on the campaign page. Only the last button keeps it: "Approve and publish" of an
 * approved own shelter, or "Send to the moderator" of the demo (#3517).
 */
export function PreviewStep({ update, onChange }: Props) {
  const t = useTranslations("Update");
  const { publish, publishingNow, failed } = usePublish();
  const { api } = useDashboard();
  return (
    <div className="pk-card">
      <p>{t(api ? "previewIntro" : "previewIntroSend")}</p>
      <ol className="campaign-updates update-preview">
        <UpdateItem update={update} />
      </ol>
      {failed ? <StatusMessage tone="danger" title={t(failed)} className="donate-error" /> : null}
      <div className="new-campaign-actions">
        <Button onClick={() => publish(update)} disabled={publishingNow}>
          {t(api ? "publish" : "send")}
        </Button>
        <Button variant="secondary" onClick={onChange} disabled={publishingNow}>
          {t("change")}
        </Button>
      </div>
    </div>
  );
}
