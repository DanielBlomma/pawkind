import type { Metadata } from "next";
import { Page } from "@pawkind/design-system";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { ProvenancePage } from "../../../../components/provenance/ProvenancePage";

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale });
  return { title: `${t("Provenance.title")} – ${t("Metadata.title")}` };
}

/** The AI results and the approvals of one campaign, for its shelter members and the moderator (B-32). */
export default async function CampaignProvenancePage({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return (
    <Page className="moderation-page">
      <ProvenancePage id={id} />
    </Page>
  );
}
