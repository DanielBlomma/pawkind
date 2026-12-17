import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import { findCampaignView } from "../lib/campaigns";
import type { DashboardCampaign } from "../lib/shelterDashboard";
import { PublishedCardParts } from "./PublishedCardParts";

/** One campaign of the demo shelter on the dashboard, with its status as text. */
export function DashboardCard({ campaign }: { campaign: DashboardCampaign }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const name = campaign.name[locale];
  // Only a published campaign has a public page and recorded donations.
  const view = campaign.status === "published" ? findCampaignView(campaign.id) : undefined;
  return (
    <li className="pk-card browse-card shelter-card">
      {/* A mock drawing of the species. The text gives the animal name and the Demo label marks it (#2192). */}
      <Image className="browse-image" src={campaign.animal.image} alt="" width={160} height={90} unoptimized />
      <h3 className="browse-name" id={`card-${campaign.id}`}>
        {view ? (
          <Link href={`/campaigns/${campaign.id}`} className="pk-link browse-link">
            {name}
          </Link>
        ) : (
          name
        )}
      </h3>
      <p className="demo-label">{t("Shelter.demoLabel")}</p>
      <p>{t("Shelter.animal", { animal: campaign.animal.name, species: t(`Species.${campaign.animal.species}`) })}</p>
      {/* The status is a word in a bordered label, never a colour alone (#2126). */}
      <p className="shelter-status">{t(`Shelter.status.${campaign.status}`)}</p>
      <p>{t(`Shelter.statusHint.${campaign.status}`)}</p>
      {view && <PublishedCardParts campaign={view.campaign} />}
    </li>
  );
}
