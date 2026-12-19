import { useTranslations } from "next-intl";

import type { CampaignUpdate } from "../../lib/campaignTypes";
import { DemoPhoto } from "./DemoPhoto";
import { LatestUpdate } from "./LatestUpdate";

/** The photos of the featured campaign, and its newest update when the campaign has one. */
export function FeaturedPhotos({ animal, update }: { animal: string; update?: CampaignUpdate }) {
  const t = useTranslations("Discover");
  return (
    <div className="discover-photos">
      <DemoPhoto src="/photos/kitten-at-market.webp" alt={t("featuredPhotoAlt", { animal })} width={740} height={520} />
      <div className="discover-photo-row">
        <DemoPhoto src="/photos/kitten-with-flower.webp" alt={t("featuredSmallPhotoAlt", { animal })} width={640} height={426} />
        {update && <LatestUpdate update={update} />}
      </div>
    </div>
  );
}
