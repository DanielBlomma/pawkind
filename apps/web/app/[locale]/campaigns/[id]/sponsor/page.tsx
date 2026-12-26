import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { CampaignLoadError } from "../../../../../components/CampaignLoadError";
import { SponsorPage } from "../../../../../components/SponsorPage";
import { fetchStepView } from "../../../../../lib/campaignStep";

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale });
  const view = await fetchStepView(id);
  const title = view ? t("Sponsor.title", { animal: view.animal.name }) : t("Campaign.loadErrorTitle");
  return { title: `${title} – ${t("Metadata.title")}` };
}

/** The sponsor page of the animal of one campaign. The Sponsor link of the receipt opens it. */
export default async function Sponsor({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const view = await fetchStepView(id);
  if (!view) return <Page><CampaignLoadError /></Page>;
  return (
    <Page className="sponsor-page">
      <SponsorPage view={view} />
    </Page>
  );
}
