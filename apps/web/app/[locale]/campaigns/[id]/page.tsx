import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { CampaignLoadError } from "../../../../components/CampaignLoadError";
import { CampaignPage } from "../../../../components/CampaignPage";
import type { Locale } from "../../../../i18n/routing";
import { fetchCampaign } from "../../../../lib/campaignApi";

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale });
  const view = await fetchCampaign(id);
  const name =
    view === null
      ? t("Campaign.loadErrorTitle")
      : view === "not-found"
        ? t("Campaign.notFoundTitle")
        : view.campaign.name[locale as Locale];
  return { title: `${name} – ${t("Metadata.title")}` };
}

// The proxy sends an id that the API does not know to the 404 page (lib/not-found.ts), so notFound() is a type guard.
export default async function Campaign({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const view = await fetchCampaign(id);
  if (view === null) return <CampaignLoadError id={id} />;
  if (view === "not-found") notFound();
  return <CampaignPage view={view} />;
}
