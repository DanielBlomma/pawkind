import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { HistoryPage } from "../../../../../components/moderation/HistoryPage";

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: `${t("Moderation.historyTitle")} – ${t("Metadata.title")}` };
}

/** The audit history of one shelter (B-26). */
export default async function ShelterHistoryPage({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return (
    <Page className="moderation-page">
      <HistoryPage kind="shelter" id={id} />
    </Page>
  );
}
