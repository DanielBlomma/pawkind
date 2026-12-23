import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { SponsorDashboardPage } from "../../../../components/SponsorDashboardPage";
import type { Locale } from "../../../../i18n/routing";
import { fetchCampaigns } from "../../../../lib/campaignApi";
import { noFilters } from "../../../../lib/campaigns";

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: `${t("Sponsors.dashboardPageTitle")} – ${t("Metadata.title")}` };
}

/** The sponsor dashboard. The sponsorships come from the storage of the browser tab, the progress from the API. */
export default async function SponsorDashboard({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Page className="sponsor-page sponsor-page--wide">
      <SponsorDashboardPage initial={await fetchCampaigns(noFilters, locale as Locale)} />
    </Page>
  );
}
