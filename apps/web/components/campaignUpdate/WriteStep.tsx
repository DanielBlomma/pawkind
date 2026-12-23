import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import { useHydrated } from "../../lib/useHydrated";
import { FileField } from "../newCampaign/FileField";
import type { Errors } from "../newCampaign/types";
import type { PhotoState } from "../newCampaign/usePhoto";
import { UpdateTextField } from "./UpdateTextField";
import { useDashboard } from "../DashboardContext";

interface Props {
  text: string;
  setText: (text: string) => void;
  photo: PhotoState;
  errors: Errors;
  onPreview: () => void;
}

/** Step 1: the required text and one optional photo with a native file input. No drag and drop. */
export function WriteStep({ text, setText, photo, errors, onPreview }: Props) {
  const t = useTranslations("Update");
  // Closed until the scripts load, because a native submit of the form loses the text (as in the sponsor forms).
  const disabled = !useHydrated();
  // The API keeps no photo yet (B-32), so an approved own shelter gets no photo field.
  const { href, api } = useDashboard();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onPreview();
      }}
      noValidate
      className="pk-card"
    >
      <UpdateTextField value={text} onChange={setText} error={errors.text} disabled={disabled} />
      {api ? null : (
        <FileField
          id="photo"
          accept="image/*"
          label={t("photoLabel")}
          hint={t("photoHint")}
          error={errors.photo}
          selected={photo.photo?.file.name}
          onFile={photo.select}
          disabled={disabled}
        />
      )}
      <div className="new-campaign-actions">
        <Button type="submit" disabled={disabled || photo.reading}>
          {t("preview")}
        </Button>
        <Link href={href} className="pk-button pk-button--secondary">
          {t("cancel")}
        </Link>
      </div>
    </form>
  );
}
