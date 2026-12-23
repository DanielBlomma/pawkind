import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { CampaignLoadError } from "../../../../components/CampaignLoadError";
import { CampaignPage } from "../../../../components/CampaignPage";
import type { Locale } from "../../../../i18n/routing";
import { fetchCampaign } from "../../../../lib/campaignApi";
import { labelledCampaign } from "../../../../lib/labelledCampaign";

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale });
  const view = await fetchCampaign(id);
  const name =
    typeof view === "object" && view !== null ? view.campaign.name[locale as Locale] : t("Campaign.loadErrorTitle");
  return { title: `${name} – ${t("Metadata.title")}` };
}

// The proxy sends an id that the API does not know to the 404 page (lib/not-found.ts). notFound() in the render gives
// HTML without lang and h1 (#2246), so a 404 here (the API failed for the proxy, then gave 404) is also a load error.
export default async function Campaign({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const view = await labelledCampaign(id);
  return (
    <Page>
      {typeof view === "object" && view !== null ? <CampaignPage view={view} /> : <CampaignLoadError id={id} />}
    </Page>
  );
}
