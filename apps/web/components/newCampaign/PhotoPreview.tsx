import { useTranslations } from "next-intl";
import Image from "next/image";

import { PhotoTips } from "./PhotoTips";
import type { PhotoState } from "./usePhoto";

/**
 * The preview of the selected photo with the photo tips next to it, before any save (B-179). The polite live region is
 * always in step 1. A new photo empties it at once and then fills it again, so a screen reader hears the tips again.
 */
export function PhotoPreview({ photo: { photo, reading } }: { photo: PhotoState }) {
  const t = useTranslations();
  return (
    <div className="photo-preview">
      {photo ? (
        <Image className="new-campaign-photo" src={photo.url} alt={t("NewCampaign.photoPreview")} width={640} height={480} unoptimized />
      ) : null}
      <div aria-live="polite">
        {reading ? <p className="photo-busy">{t("PhotoTips.busy")}</p> : null}
        {photo ? <PhotoTips /> : null}
      </div>
    </div>
  );
}
