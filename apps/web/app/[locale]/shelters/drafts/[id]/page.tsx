import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { DashboardProvider } from "../../../../../components/DashboardContext";
import { DraftEditorPage } from "../../../../../components/draftEditor/DraftEditorPage";
import { OwnDraft } from "../../../../../components/draftEditor/OwnDraft";
import { redirect } from "../../../../../i18n/navigation";
import { dashboardOf, type SearchParams } from "../../../../../lib/dashboardOf";
import { fetchOwnCampaign, fetchOwnPhoto } from "../../../../../lib/ownCampaignApi";

interface Props {
  params: Promise<{ locale: string; id: string }>;
  searchParams: SearchParams;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: `${t("DraftEditor.editTitle")} – ${t("Metadata.title")}` };
}

/**
 * Screen 6: the draft editor of a new campaign, its preview and Approve and publish (B-13). An approved own shelter
 * edits its campaign of the API (B-22); the demo and a shelter that is not approved use the browser tab.
 */
export default async function DraftEditorRoute({ params, searchParams }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const dashboard = await dashboardOf(searchParams);
  if (!dashboard) return redirect({ href: "/shelters", locale });
  return (
    <Page className="shelter-page">
      <DashboardProvider value={dashboard}>
        {dashboard.api ? (
          <OwnDraft
            id={id}
            found={await fetchOwnCampaign(dashboard.shelterId, id)}
            photo={await fetchOwnPhoto(dashboard.shelterId, id)}
          />
        ) : (
          <DraftEditorPage id={id} />
        )}
      </DashboardProvider>
    </Page>
  );
}
