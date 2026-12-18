import { useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { Shelter } from "../lib/campaigns";
import type { Dashboard } from "../lib/dashboardScope";
import type { DashboardDonations } from "../lib/shelterApi";
import { shelterCampaigns } from "../lib/shelterDashboard";
import { DashboardCard } from "./DashboardCard";
import { DashboardProvider } from "./DashboardContext";
import { DonationsError } from "./DonationsError";
import { LogOut } from "./login/LogOut";
import { NewCampaignCards } from "./NewCampaignCards";

type Props = { dashboard: Dashboard; shelter: Shelter; donations: DashboardDonations | null; email?: string };

/**
 * Screen 5: the dashboard of the demo shelter, or of the shelter of the logged-in member (email). It lists the
 * campaigns of the shelter with their status as text, and the donations of the API on each published card (null
 * when the API does not answer).
 */
export function ShelterDashboard({ dashboard, shelter, donations, email }: Props) {
  const t = useTranslations();
  return (
    <DashboardProvider value={dashboard}>
      <h1>{t("Shelter.title")}</h1>
      <p className="shelter-name">
        {t("Shelter.shelterAt", { shelter: shelter.name, location: t(`Locations.${shelter.location}`) })}{" "}
        {!email && <span className="demo-label">{t("Shelter.demoLabel")}</span>}
      </p>
      {email ? <LogOut email={email} /> : <p>{t("Shelter.noLogin")}</p>}
      <p>
        <Link href={`/shelters/new${dashboard.query}`} className="pk-button pk-button--primary">
          {t("NewCampaign.title")}
        </Link>
      </p>
      <h2>{t("Shelter.campaignsTitle")}</h2>
      {!donations && <DonationsError href={dashboard.href} />}
      <ul className="browse-list">
        <NewCampaignCards />
        {shelterCampaigns(dashboard.shelterId).map((campaign) => (
          <DashboardCard key={campaign.id} campaign={campaign} donations={donations?.[campaign.id]} query={dashboard.query} />
        ))}
      </ul>
    </DashboardProvider>
  );
}
