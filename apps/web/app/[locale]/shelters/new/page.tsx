import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { NewCampaignForm } from "../../../../components/newCampaign/NewCampaignForm";

interface Props {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: `${t("NewCampaign.title")} – ${t("Metadata.title")}` };
}

/** "New campaign" on the shelter dashboard opens the 3 steps: photo, verified facts and review (screen 5). */
export default async function NewCampaign({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <NewCampaignForm />;
}
