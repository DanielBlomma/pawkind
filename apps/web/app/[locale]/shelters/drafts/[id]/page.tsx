import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { DraftEditorPage } from "../../../../../components/draftEditor/DraftEditorPage";

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: `${t("DraftEditor.editTitle")} – ${t("Metadata.title")}` };
}

/** Screen 6: the draft editor of a new campaign, its preview and Approve and publish (B-13). */
export default async function DraftEditorRoute({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <DraftEditorPage id={id} />;
}
