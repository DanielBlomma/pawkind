import { useLocale, useTranslations } from "next-intl";
import Image from "next/image";

import { Link } from "../i18n/navigation";
import type { Locale } from "../i18n/routing";
import { dashboardCampaigns, demoShelter, type DashboardCampaign } from "../lib/shelterDashboard";
import { NewCampaignCards } from "./NewCampaignCards";

/** Screen 5: the dashboard of the demo shelter. It lists the campaigns of the shelter with their status as text. */
export function ShelterDashboard() {
  const t = useTranslations();
  return (
    <>
      <h1>{t("Shelter.title")}</h1>
      <p className="shelter-name">
        {t("Shelter.shelterAt", { shelter: demoShelter.name, location: t(`Locations.${demoShelter.location}`) })}{" "}
        <span className="demo-label">{t("Shelter.demoLabel")}</span>
      </p>
      <p>{t("Shelter.noLogin")}</p>
      <p>
        <Link href="/shelters/new" className="pk-button pk-button--primary">
          {t("NewCampaign.title")}
        </Link>
      </p>
      <h2>{t("Shelter.campaignsTitle")}</h2>
      <ul className="browse-list">
        <NewCampaignCards />
        {dashboardCampaigns.map((campaign) => (
          <DashboardCard key={campaign.id} campaign={campaign} />
        ))}
      </ul>
    </>
  );
}

function DashboardCard({ campaign }: { campaign: DashboardCampaign }) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const name = campaign.name[locale];
  return (
    <li className="pk-card browse-card shelter-card">
      {/* A mock drawing of the species. The text gives the animal name and the Demo label marks it (#2192). */}
      <Image className="browse-image" src={campaign.animal.image} alt="" width={160} height={90} unoptimized />
      <h3 className="browse-name">
        {/* Only a published campaign has a public page. */}
        {campaign.status === "published" ? (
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
    </li>
  );
}
