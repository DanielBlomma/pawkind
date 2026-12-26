import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { DashboardProvider } from "../../../../components/DashboardContext";
import { NewCampaignPage } from "../../../../components/newCampaign/NewCampaignPage";
import { redirect } from "../../../../i18n/navigation";
import { dashboardOf, type SearchParams } from "../../../../lib/dashboardOf";

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: SearchParams;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: `${t("NewCampaign.title")} – ${t("Metadata.title")}` };
}

/**
 * "New campaign" on the shelter dashboard opens the 3 steps: photo, verified facts and review (screen 5). The draft
 * goes to the dashboard where the flow started.
 */
export default async function NewCampaign({ params, searchParams }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const dashboard = await dashboardOf(searchParams);
  if (!dashboard) return redirect({ href: "/shelters", locale });
  return (
    <Page className="shelter-page">
      <DashboardProvider value={dashboard}>
        <NewCampaignPage />
      </DashboardProvider>
    </Page>
  );
}
