import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { SponsorDashboardPage } from "../../../../components/SponsorDashboardPage";

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: `${t("Sponsors.dashboardPageTitle")} – ${t("Metadata.title")}` };
}

/** The sponsor dashboard. The sponsorships come from the storage of the browser tab. */
export default async function SponsorDashboard({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SponsorDashboardPage />;
}
