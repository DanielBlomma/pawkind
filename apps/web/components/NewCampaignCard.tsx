import { useTranslations } from "next-intl";
import Image from "next/image";

import { Link } from "../i18n/navigation";
import type { NewCampaign } from "../lib/newCampaignStore";
import { useDashboard } from "./DashboardContext";

/** A Draft with the button "Edit draft" (and, while waiting for review, when it can publish), or a published preview. */
export function NewCampaignCard({ campaign }: { campaign: NewCampaign }) {
  const t = useTranslations();
  const { query, review } = useDashboard();
  const published = campaign.status === "published" && campaign.parts;
  const waiting = !published && review?.shelter_status === "waiting_for_review";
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
      {waiting && <p>{t("DraftEditor.publishAfterApproval")}</p>}
      <p>
        {/* The link name stays short. The card heading is its description (#2363). */}
        <Link href={`/shelters/drafts/${campaign.id}${query}`} className={published ? "pk-link draft-link" : "pk-button pk-button--secondary"} aria-describedby={headingId}>
          {t(published ? "DraftEditor.previewLink" : "DraftEditor.editLink")}
        </Link>
      </p>
    </li>
  );
}
