import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { UpdateForm } from "../../../../../components/campaignUpdate/UpdateForm";
import { DashboardProvider } from "../../../../../components/DashboardContext";
import { redirect } from "../../../../../i18n/navigation";
import type { Locale } from "../../../../../i18n/routing";
import { dashboardOf, type SearchParams } from "../../../../../lib/dashboardOf";
import { shelterCampaigns } from "../../../../../lib/shelterDashboard";

interface Props {
  params: Promise<{ locale: string; id: string }>;
  searchParams: SearchParams;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: `${t("Update.title")} – ${t("Metadata.title")}` };
}

/**
 * "Write update" on the shelter dashboard opens this page (screen 7). The proxy sends an unknown campaign to 404.
 * Only the published campaigns of the shelter of the dashboard get updates (#2330); another campaign goes back to it.
 * An own shelter keeps updates only in the API, so only an approved own shelter (api) writes one (B-32).
 */
export default async function Update({ params, searchParams }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const dashboard = await dashboardOf(searchParams);
  if (!dashboard) return redirect({ href: "/shelters", locale });
  const campaign = shelterCampaigns(dashboard.shelterId).find((item) => item.id === id && item.status === "published");
  if (!campaign || (dashboard.query && !dashboard.api)) return redirect({ href: dashboard.href, locale });
  return (
    <Page className="shelter-page">
      <DashboardProvider value={dashboard}>
        <UpdateForm campaignId={campaign.id} campaignName={campaign.name[locale as Locale]} />
      </DashboardProvider>
    </Page>
  );
}
