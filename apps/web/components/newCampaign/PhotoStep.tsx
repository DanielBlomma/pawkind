import { Button } from "@pawkind/design-system";
import { useTranslations } from "next-intl";
import Image from "next/image";
import type { FormEvent } from "react";

import { Link } from "../../i18n/navigation";
import { FileField } from "./FileField";
import type { StepProps } from "./types";
import type { PhotoState } from "./usePhoto";
import { useDashboard } from "../DashboardContext";

/** Step 1: the own photo of the shelter, with a native file input and a preview. */
export function PhotoStep({ photo, errors, showErrors, goTo }: StepProps & { photo: PhotoState }) {
  const t = useTranslations("NewCampaign");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (photo.reading) return;
    if (photo.photo) goTo(2);
    else showErrors({ photo: errors.photo ?? t("errors.photoRequired") });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="pk-card">
      <FileField
        id="photo"
        accept="image/*"
        label={t("photoLabel")}
        hint={t("photoHint")}
        error={errors.photo}
        selected={photo.photo?.file.name}
        onFile={photo.select}
      />
      {photo.photo ? (
        <Image className="new-campaign-photo" src={photo.photo.url} alt={t("photoPreview")} width={640} height={480} unoptimized />
      ) : null}
      <div className="new-campaign-actions">
        <Button type="submit" disabled={photo.reading}>
          {t("continue")}
        </Button>
        <Link href={useDashboard().href} className="pk-button pk-button--secondary">
          {t("cancel")}
        </Link>
      </div>
    </form>
  );
}
