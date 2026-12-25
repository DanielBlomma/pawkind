import { useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { DemoCampaign } from "../lib/demo/demoTypes";
import { CardPhoto } from "./CardPhoto";
import { useDashboard } from "./DashboardContext";
import { DemoStatusText } from "./demo/DemoStatusText";

/** A tab draft of an own shelter has no status: it is a Draft. */
type Props = { campaign: Omit<DemoCampaign, "status"> & Partial<DemoCampaign> };

/** A new campaign with its status. A Draft or a Rejected one has "Edit draft"; a sent one has its preview. */
export function NewCampaignCard({ campaign }: Props) {
  const t = useTranslations();
  const { query, review } = useDashboard();
  const status = campaign.status ?? "draft";
  const edit = status === "draft" || status === "rejected";
  const waiting = review?.shelter_status === "waiting_for_review";
  const headingId = `new-campaign-${campaign.id}`;
  return (
    <li className="pk-card browse-card shelter-card">
      {/* The photo of the shelter. The text gives the animal name, so the photo has alt="" as on the other cards. */}
      <CardPhoto image={campaign.photo} demo={false} />
      <h3 id={headingId} className="browse-name">
        {campaign.parts?.title ?? t("NewCampaign.campaignName", { animal: campaign.animalName })}
      </h3>
      <p>{t("Shelter.animal", { animal: campaign.animalName, species: t(`NewCampaign.species.${campaign.species}`) })}</p>
      <DemoStatusText status={status} reason={campaign.reason} />
      {waiting && <p>{t("DraftEditor.publishAfterApproval")}</p>}
      <p>
        {/* The link name stays short. The card heading is its description (#2363). */}
        <Link href={`/shelters/drafts/${campaign.id}${query}`} className={edit ? "pk-button pk-button--secondary" : "pk-link draft-link"} aria-describedby={headingId}>
          {t(edit ? "DraftEditor.editLink" : "DraftEditor.previewLink")}
        </Link>
      </p>
    </li>
  );
}
