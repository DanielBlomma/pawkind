import { Page } from "@pawkind/design-system";
import { setRequestLocale } from "next-intl/server";

import { ShelterDashboard } from "../../../../components/ShelterDashboard";
import { demoDashboard } from "../../../../lib/dashboardScope";
import { sendDonorAway } from "../../../../lib/donorAway";
import { pageMetadata } from "../../../../lib/pageTitle";
import { fetchDashboardDonations } from "../../../../lib/shelterApi";
import { demoShelter, demoShelterId } from "../../../../lib/shelterDashboard";

interface Props {
  params: Promise<{ locale: string }>;
}

export function generateMetadata({ params }: Props) {
  return pageMetadata(params, "shelters");
}

/** "Try the demo shelter" opens the demo shelter dashboard without login (#2302, #2595). Not for a donor (B-119). */
export default async function DemoShelterPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  await sendDonorAway(locale);
  const donations = await fetchDashboardDonations(demoShelterId);
  return (
    <Page className="shelter-page shelter-page--wide">
      <ShelterDashboard dashboard={demoDashboard} shelter={demoShelter} donations={donations} />
    </Page>
  );
}
