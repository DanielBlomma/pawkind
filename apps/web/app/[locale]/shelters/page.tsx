import { Page } from "@pawkind/design-system";
import { setRequestLocale } from "next-intl/server";

import { ShelterStart } from "../../../components/login/ShelterStart";
import { ShelterDashboard } from "../../../components/ShelterDashboard";
import { redirect } from "../../../i18n/navigation";
import { shelters } from "../../../lib/campaigns";
import { ownDashboard } from "../../../lib/dashboardScope";
import { fetchOwnCampaigns } from "../../../lib/ownCampaignApi";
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
 * "Log in" and "Try the demo shelter" (#2595). The moderator goes to the review queue (B-26). A shelter of a sign-up is
 * not in the demo data, so its name comes from the account (B-62). A donor goes to "My animals" (B-119).
 */
export default async function SheltersPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const account = await currentAccount();
  if (!account) {
    return (
      <Page className="shelter-page">
        <ShelterStart />
      </Page>
    );
  }
  const id = account.shelter_id;
  if (!id) return redirect({ href: account.role === "donor" ? "/my-animals" : "/moderation", locale });
  const shelter = shelters.find((item) => item.id === id) ?? { name: account.shelter_name ?? id };
  const donations = await fetchDashboardDonations(id, await sessionHeaders());
  const dashboard = ownDashboard(id, account);
  const own = dashboard.api ? await fetchOwnCampaigns(id) : undefined;
  const props = { dashboard, shelter, donations, email: account.email, review: account, own };
  return (
    <Page className="shelter-page shelter-page--wide">
      <ShelterDashboard {...props} />
    </Page>
  );
}
