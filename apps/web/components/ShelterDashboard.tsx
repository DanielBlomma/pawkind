import { useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { DashboardDonations } from "../lib/shelterApi";
import { dashboardCampaigns, demoShelter } from "../lib/shelterDashboard";
import { DashboardCard } from "./DashboardCard";
import { DonationsError } from "./DonationsError";
import { NewCampaignCards } from "./NewCampaignCards";

/**
 * Screen 5: the dashboard of the demo shelter. It lists the campaigns of the shelter with their status as text, and
 * the donations of the API on each published card (null when the API does not answer).
 */
export function ShelterDashboard({ donations }: { donations: DashboardDonations | null }) {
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
      {!donations && <DonationsError />}
      <ul className="browse-list">
        <NewCampaignCards />
        {dashboardCampaigns.map((campaign) => (
          <DashboardCard key={campaign.id} campaign={campaign} donations={donations?.[campaign.id]} />
        ))}
      </ul>
    </>
  );
}
