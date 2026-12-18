import { useTranslations } from "next-intl";
import Image from "next/image";

import { Link } from "../i18n/navigation";
import type { NewCampaign } from "../lib/newCampaignStore";
import { useDashboard } from "./DashboardContext";

/** One new campaign: a Draft with "Edit draft", or a published preview with "View preview" (B-13). */
export function NewCampaignCard({ campaign }: { campaign: NewCampaign }) {
  const t = useTranslations();
  const { query } = useDashboard();
  const published = campaign.status === "published" && campaign.parts;
  const headingId = `new-campaign-${campaign.id}`;
  return (
    <li className="pk-card browse-card shelter-card">
      {/* The photo of the shelter. The text gives the animal name, so the photo has alt="" as on the other cards. */}
      <Image className="browse-image" src={campaign.photo} alt="" width={160} height={90} unoptimized />
      <h3 id={headingId} className="browse-name">
        {published ? campaign.parts?.title : t("NewCampaign.campaignName", { animal: campaign.animalName })}
      </h3>
      <p>{t("Shelter.animal", { animal: campaign.animalName, species: t(`NewCampaign.species.${campaign.species}`) })}</p>
      <p className="shelter-status">{t(published ? "Shelter.status.published" : "Shelter.status.draft")}</p>
      <p>{t(published ? "DraftEditor.publishedText" : "Shelter.statusHint.draft")}</p>
      <p>
        {/* The link name stays short. The card heading is its description (#2363). */}
        <Link href={`/shelters/drafts/${campaign.id}${query}`} className="pk-link draft-link" aria-describedby={headingId}>
          {t(published ? "DraftEditor.previewLink" : "DraftEditor.editLink")}
        </Link>
      </p>
    </li>
  );
}
