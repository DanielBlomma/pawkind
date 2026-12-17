import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { UpdateForm } from "../../../../../components/campaignUpdate/UpdateForm";
import { redirect } from "../../../../../i18n/navigation";
import type { Locale } from "../../../../../i18n/routing";
import { dashboardCampaigns } from "../../../../../lib/shelterDashboard";

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

/** The published campaigns of the demo shelter. Only they get updates (#2330). */
const updatable = dashboardCampaigns.filter((campaign) => campaign.status === "published");

export function generateStaticParams() {
  return updatable.map((campaign) => ({ id: campaign.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: `${t("Update.title")} – ${t("Metadata.title")}` };
}

/**
 * "Write update" on the shelter dashboard opens this page (screen 7). The proxy sends an unknown campaign to the 404 page.
 * A campaign of another shelter goes back to the dashboard, because the demo shelter updates only its own campaigns.
 */
export default async function Update({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const campaign = updatable.find((item) => item.id === id);
  if (!campaign) return redirect({ href: "/shelters", locale });
  return <UpdateForm campaignId={campaign.id} campaignName={campaign.name[locale as Locale]} />;
}
