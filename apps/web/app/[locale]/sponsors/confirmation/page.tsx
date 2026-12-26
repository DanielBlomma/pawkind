import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { SponsorConfirmationPage } from "../../../../components/SponsorConfirmationPage";
import type { Locale } from "../../../../i18n/routing";
import { fetchCampaigns } from "../../../../lib/campaignApi";
import { noFilters } from "../../../../lib/campaigns";

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ ref?: string | string[] }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: `${t("Sponsors.confirmationPageTitle")} – ${t("Metadata.title")}` };
}

/**
 * The confirmation step. The reference comes from the URL, the sponsorship from the storage of the browser tab, and the
 * names of the campaigns from the API.
 */
export default async function SponsorConfirmation({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { ref } = await searchParams;
  const views = (await fetchCampaigns(noFilters, locale as Locale)) ?? undefined;
  return (
    <Page className="sponsor-page">
      <SponsorConfirmationPage reference={typeof ref === "string" ? ref : ""} views={views} />
    </Page>
  );
}
