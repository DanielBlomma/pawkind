import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";

import { DonatePage } from "../../../../../components/DonatePage";
import { findCampaignView } from "../../../../../lib/campaigns";

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale });
  const view = findCampaignView(id);
  const title = view ? t("Donate.title", { animal: view.animal.name }) : t("Campaign.notFoundTitle");
  return { title: `${title} – ${t("Metadata.title")}` };
}

/** The amount step. The form reads a valid ?amount= (from Back or the Change link of the review page) from the URL. */
export default async function Donate({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const view = findCampaignView(id);
  if (!view) notFound();
  return (
    <Page>
      <DonatePage view={view} />
    </Page>
  );
}
