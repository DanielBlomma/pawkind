import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import type { StoredUpdate } from "../../lib/campaignUpdates";
import { UpdateItem } from "../UpdateItem";
import { usePublish } from "./usePublish";

interface Props {
  update: Omit<StoredUpdate, "id">;
  onChange: () => void;
}

/** Step 2: the update as donors see it on the campaign page. Only "Approve and publish" saves it (#2330). */
export function PreviewStep({ update, onChange }: Props) {
  const t = useTranslations("Update");
  const { publish, publishingNow, failed } = usePublish();
  return (
    <div className="pk-card">
      <p>{t("previewIntro")}</p>
      <ol className="campaign-updates update-preview">
        <UpdateItem update={update} />
      </ol>
      {failed ? <StatusMessage tone="danger" title={t(failed)} className="donate-error" /> : null}
      <div className="new-campaign-actions">
        <Button onClick={() => publish(update)} disabled={publishingNow}>
          {t("publish")}
        </Button>
        <Button variant="secondary" onClick={onChange} disabled={publishingNow}>
          {t("change")}
        </Button>
      </div>
    </div>
  );
}
