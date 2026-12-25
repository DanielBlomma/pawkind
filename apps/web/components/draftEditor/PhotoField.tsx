import { Button, StatusMessage } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { FileField } from "../newCampaign/FileField";
import type { OwnPhoto } from "./useOwnPhoto";

type Props = { photo: OwnPhoto; campaignId: string; disabled: boolean };

/**
 * The photo upload of a campaign without a photo (B-23, B-66). The photo goes to the API at once. When the API can have it
 * after a lost answer, the button sends the same photo again.
 */
export function PhotoField({ photo, campaignId, disabled }: Props) {
  const t = useTranslations();
  if (photo.error === "unknown") {
    return (
      <StatusMessage tone="danger" title={t("DraftEditor.photoUnknown")} className="donate-error">
        <Button variant="secondary" onClick={() => void photo.retry(campaignId)} disabled={disabled}>
          {t("DraftEditor.photoRetry")}
        </Button>
      </StatusMessage>
    );
  }
  const errors = { type: t("NewCampaign.errors.photoType"), refused: t("DraftEditor.photoUploadError") };
  return (
    <FileField
      id="photo"
      accept="image/*"
      label={t("NewCampaign.photoLabel")}
      hint={t("DraftEditor.photoHint")}
      error={photo.error ? errors[photo.error] : undefined}
      onFile={(file) => void photo.select(campaignId, file)}
      disabled={disabled}
    />
  );
}
