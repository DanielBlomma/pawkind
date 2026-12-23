import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { SponsorPage } from "../../../../../components/SponsorPage";
import { findCampaignView } from "../../../../../lib/campaigns";

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale });
  const view = findCampaignView(id);
  const title = view ? t("Sponsor.title", { animal: view.animal.name }) : t("Campaign.notFoundTitle");
  return { title: `${title} – ${t("Metadata.title")}` };
}

/** The sponsor page of the animal of one campaign. The Sponsor link of the receipt opens it. */
export default async function Sponsor({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const view = findCampaignView(id);
  if (!view) notFound();
  return (
    <Page className="sponsor-page">
      <SponsorPage view={view} />
    </Page>
  );
}
