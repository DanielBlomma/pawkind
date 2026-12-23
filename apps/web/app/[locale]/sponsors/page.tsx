import { Page } from "@pawkind/design-system";
import { setRequestLocale } from "next-intl/server";

import { SponsorDiscoveryPage } from "../../../components/SponsorDiscoveryPage";
import type { Locale } from "../../../i18n/routing";
import { fetchCampaigns } from "../../../lib/campaignApi";
import { noFilters } from "../../../lib/campaigns";
import { pageMetadata } from "../../../lib/pageTitle";

interface Props {
  params: Promise<{ locale: string }>;
}

export function generateMetadata({ params }: Props) {
  return pageMetadata(params, "sponsors");
}

export default async function SponsorsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return (
    <Page className="sponsor-page sponsor-page--wide">
      <SponsorDiscoveryPage initial={await fetchCampaigns(noFilters, locale as Locale)} />
    </Page>
  );
}
