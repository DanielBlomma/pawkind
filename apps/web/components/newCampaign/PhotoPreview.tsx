import { useTranslations } from "next-intl";
import Image from "next/image";

import { photoTips } from "../../lib/photoTips";
import { PhotoTips } from "./PhotoTips";
import type { PhotoState } from "./usePhoto";

/**
 * The preview of the selected photo with the photo tips next to it, before any save (B-179). The polite live region is
 * always in step 1. It gives the tips as one text, because a screen reader can read a new list in a wrong sequence. A
 * new photo empties it at once and then fills it again, so a screen reader hears the tips again.
 */
export function PhotoPreview({ photo: { photo, reading } }: { photo: PhotoState }) {
  const t = useTranslations();
  const tips = photoTips.map((tip) => t(`PhotoTips.tips.${tip}`)).join(" ");
  return (
    <div className="photo-preview">
      <div aria-live="polite" aria-atomic="true" className="pk-visually-hidden">
        {photo ? t("PhotoTips.announce", { name: photo.file.name, tips }) : ""}
      </div>
      {reading ? <p className="photo-busy">{t("PhotoTips.busy")}</p> : null}
      {photo ? (
        <>
          <Image className="new-campaign-photo" src={photo.url} alt={t("NewCampaign.photoPreview")} width={640} height={480} unoptimized />
          <PhotoTips />
        </>
      ) : null}
    </div>
  );
}
