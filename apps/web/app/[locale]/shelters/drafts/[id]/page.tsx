import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { DashboardProvider } from "../../../../../components/DashboardContext";
import { DraftEditorPage } from "../../../../../components/draftEditor/DraftEditorPage";
import { redirect } from "../../../../../i18n/navigation";
import { dashboardOf, type SearchParams } from "../../../../../lib/dashboardOf";

interface Props {
  params: Promise<{ locale: string; id: string }>;
  searchParams: SearchParams;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: `${t("DraftEditor.editTitle")} – ${t("Metadata.title")}` };
}

/** Screen 6: the draft editor of a new campaign, its preview and Approve and publish (B-13). */
export default async function DraftEditorRoute({ params, searchParams }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const dashboard = await dashboardOf(searchParams);
  if (!dashboard) return redirect({ href: "/shelters", locale });
  return (
    <DashboardProvider value={dashboard}>
      <DraftEditorPage id={id} />
    </DashboardProvider>
  );
}
