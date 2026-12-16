import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { CampaignPage } from "../../../../components/CampaignPage";
import type { Locale } from "../../../../i18n/routing";
import { campaigns, findCampaignView } from "../../../../lib/campaigns";

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

export function generateStaticParams() {
  return campaigns.map((campaign) => ({ id: campaign.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale });
  const view = findCampaignView(id);
  const name = view ? view.campaign.name[locale as Locale] : t("Campaign.notFoundTitle");
  return { title: `${name} – ${t("Metadata.title")}` };
}

export default async function Campaign({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const view = findCampaignView(id);
  if (!view) notFound();
  return <CampaignPage view={view} />;
}
