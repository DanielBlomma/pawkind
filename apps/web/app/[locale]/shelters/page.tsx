import { setRequestLocale } from "next-intl/server";

import { NoDashboard } from "../../../components/login/NoDashboard";
import { ShelterStart } from "../../../components/login/ShelterStart";
import { ShelterDashboard } from "../../../components/ShelterDashboard";
import { shelters } from "../../../lib/campaigns";
import { ownDashboard } from "../../../lib/dashboardScope";
import { pageMetadata } from "../../../lib/pageTitle";
import { currentAccount, sessionHeaders } from "../../../lib/session";
import { fetchDashboardDonations } from "../../../lib/shelterApi";

interface Props {
  params: Promise<{ locale: string }>;
}

export function generateMetadata({ params }: Props) {
  return pageMetadata(params, "shelters");
}

/**
 * "For shelters": the dashboard of the own shelter for a logged-in member (B-19). Without login it shows "Log in" and
 * "Try the demo shelter" (#2595). The moderator has no shelter dashboard.
 */
export default async function SheltersPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const account = await currentAccount();
  if (!account) return <ShelterStart />;
  const shelter = shelters.find((item) => item.id === account.shelter_id);
  if (!shelter) return <NoDashboard email={account.email} />;
  const donations = await fetchDashboardDonations(shelter.id, await sessionHeaders());
  const dashboard = ownDashboard(shelter.id);
  return <ShelterDashboard dashboard={dashboard} shelter={shelter} donations={donations} email={account.email} />;
}
