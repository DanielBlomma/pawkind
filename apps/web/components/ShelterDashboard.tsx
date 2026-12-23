import { useTranslations } from "next-intl";

import { Link } from "../i18n/navigation";
import type { Dashboard, Review } from "../lib/dashboardScope";
import type { OwnCampaign } from "../lib/ownCampaign";
import type { DashboardDonations } from "../lib/shelterApi";
import { shelterCampaigns } from "../lib/shelterDashboard";
import { DashboardCard } from "./DashboardCard";
import { DashboardProvider } from "./DashboardContext";
import { DashboardNewCampaigns } from "./DashboardNewCampaigns";
import { DashboardHeader, type DashboardShelter } from "./DashboardHeader";
import { DonationsError } from "./DonationsError";
import { EditPageLink } from "./shelterPage/EditPageLink";

type Props = {
  dashboard: Dashboard;
  shelter: DashboardShelter;
  donations: DashboardDonations | null;
  email?: string;
  review?: Review;
  own?: OwnCampaign[] | null;
};

/** Screen 5: the demo dashboard, or the shelter of a member (email) and its review. own: API campaigns. */
export function ShelterDashboard({ dashboard, shelter, donations, email, review, own }: Props) {
  const t = useTranslations();
  return (
    <DashboardProvider value={dashboard}>
      <DashboardHeader shelter={shelter} email={email} review={review} />
      <p>
        <Link href={`/shelters/new${dashboard.query}`} className="pk-button pk-button--primary">
          {t("NewCampaign.title")}
        </Link>
      </p>
      <EditPageLink dashboard={dashboard} />
      <h2>{t("Shelter.campaignsTitle")}</h2>
      {!donations && <DonationsError href={dashboard.href} />}
      {own === null && <DonationsError href={dashboard.href} message="Shelter.campaignsError" />}
      <ul className="browse-list">
        <DashboardNewCampaigns api={dashboard.api} own={own} />
        {shelterCampaigns(dashboard.shelterId).map((campaign) => (
          <DashboardCard key={campaign.id} campaign={campaign} donations={donations?.[campaign.id]} query={dashboard.query} />
        ))}
      </ul>
    </DashboardProvider>
  );
}
