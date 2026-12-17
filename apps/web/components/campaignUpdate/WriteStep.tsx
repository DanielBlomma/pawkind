import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";

import { Link } from "../../i18n/navigation";
import { FileField } from "../newCampaign/FileField";
import type { Errors } from "../newCampaign/types";
import type { PhotoState } from "../newCampaign/usePhoto";
import { UpdateTextField } from "./UpdateTextField";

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
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onPreview();
      }}
      noValidate
    >
      <UpdateTextField value={text} onChange={setText} error={errors.text} />
      <FileField
        id="photo"
        accept="image/*"
        label={t("photoLabel")}
        hint={t("photoHint")}
        error={errors.photo}
        selected={photo.photo?.file.name}
        onFile={photo.select}
      />
      <div className="new-campaign-actions">
        <Button type="submit" disabled={photo.reading}>
          {t("preview")}
        </Button>
        <Link href="/shelters" className="pk-button pk-button--secondary">
          {t("cancel")}
        </Link>
      </div>
    </form>
  );
}
