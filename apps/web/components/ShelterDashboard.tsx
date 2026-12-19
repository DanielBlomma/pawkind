import { useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { Dashboard } from "../lib/dashboardScope";
import type { DashboardDonations } from "../lib/shelterApi";
import { shelterCampaigns } from "../lib/shelterDashboard";
import { DashboardCard } from "./DashboardCard";
import { DashboardProvider } from "./DashboardContext";
import { DashboardHeader, type DashboardShelter } from "./DashboardHeader";
import { DonationsError } from "./DonationsError";
import type { Review } from "./login/ReviewStatus";
import { NewCampaignCards } from "./NewCampaignCards";

type Props = {
  dashboard: Dashboard;
  shelter: DashboardShelter;
  donations: DashboardDonations | null;
  email?: string;
  review?: Review;
};

/**
 * Screen 5: the dashboard of the demo, or of the shelter of the member (email) with its review status. donations is null
 * without the API.
 */
export function ShelterDashboard({ dashboard, shelter, donations, email, review }: Props) {
  const t = useTranslations();
  return (
    <DashboardProvider value={dashboard}>
      <DashboardHeader shelter={shelter} email={email} review={review} />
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
