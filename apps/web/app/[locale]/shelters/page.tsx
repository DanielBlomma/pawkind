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
 * "For shelters": the dashboard of the own shelter for a logged-in member (B-19). Without login it shows "Sign up",
 * "Log in" and "Try the demo shelter" (#2595). The moderator has no shelter dashboard. A shelter of a sign-up is not in
 * the demo data, so its name comes from the account (B-62).
 */
export default async function SheltersPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const account = await currentAccount();
  if (!account) return <ShelterStart />;
  const id = account.shelter_id;
  if (!id) return <NoDashboard email={account.email} />;
  const shelter = shelters.find((item) => item.id === id) ?? { name: account.shelter_name ?? id };
  const donations = await fetchDashboardDonations(id, await sessionHeaders());
  const dashboard = ownDashboard(id, account.shelter_status === "approved");
  return <ShelterDashboard dashboard={dashboard} shelter={shelter} donations={donations} email={account.email} />;
}
