import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { DonatePage } from "../../../../../components/DonatePage";
import { campaigns, findCampaignView } from "../../../../../lib/campaigns";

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
  const title = view ? t("Campaign.donateTitle", { animal: view.animal.name }) : t("Campaign.notFoundTitle");
  return { title: `${title} – ${t("Metadata.title")}` };
}

/** The route of the donation flow for one campaign. A later task builds the flow on this route. */
export default async function Donate({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const view = findCampaignView(id);
  if (!view) notFound();
  return <DonatePage view={view} />;
}
