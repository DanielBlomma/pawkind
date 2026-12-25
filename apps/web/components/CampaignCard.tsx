import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import type { CampaignContent } from "../lib/previewContent";
import { CampaignProgress } from "./CampaignProgress";

type Props = { content: CampaignContent; photo: ReactNode; children: ReactNode };

/** The card of the campaign page and of the live preview: the photo, the animal, the progress and Donate (children). */
export function CampaignCard({ content: { campaign, animal, shelter }, photo, children }: Props) {
  const t = useTranslations();
  return (
    <div className="pk-card">
      {photo && <div className="card-photo">{photo}</div>}
      {shelter.location && (
        <p>{t("Browse.animalAt", { animal: animal.name, shelter: shelter.name, location: t(`Locations.${shelter.location}`) })}</p>
      )}
      <div className="campaign-progress">
        <CampaignProgress campaign={campaign} />
      </div>
      {children}
    </div>
  );
}
